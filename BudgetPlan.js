import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  View, Text, TextInput, Button, FlatList, StyleSheet, Alert,
  ActivityIndicator, TouchableOpacity, SafeAreaView
} from "react-native";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { firestore } from "./firebaseConfig";
import { publishCart } from "./cartSync";
const { FOOD_DB } = require("./ClinicalData");
const { buildGroceryList } = require("./BudgetEngine");
const { initCart, increment, decrement, cartTotal: calculateCartTotal, cartLines, canIncrement } = require("./CartLogic");
import { theme } from "./Theme";

const CONDITION_OPTIONS = [
  { key: "diabetic", label: "High Diabetic" },
  { key: "cholesterol", label: "High Cholesterol" },
  { key: "bp", label: "High Blood Pressure" },
  { key: "cardio", label: "Cardio" },
  { key: "normal", label: "Normal" },
];

function isChipDisabled(current, key) {
  return key === "normal"
    ? current.some((condition) => condition !== "normal")
    : current.includes("normal");
}

function toggleCondition(current, key) {
  if (isChipDisabled(current, key)) return current;
  if (current.includes(key)) return current.filter((condition) => condition !== key);
  if (key === "normal") return ["normal"];
  return [...current.filter((condition) => condition !== "normal"), key];
}

function conditionLabels(selectedConditions) {
  return CONDITION_OPTIONS
    .filter(({ key }) => selectedConditions.includes(key))
    .map(({ label }) => label)
    .join(", ");
}

const GroceryItemRow = React.memo(function GroceryItemRow({ item, quantity, canAdd, onIncrement, onDecrement }) {
  return (
    <View style={[styles.itemRow, quantity === 0 && styles.itemRowDim]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>{item.unit} · {item.price} PKR each</Text>
        <Text style={styles.itemWhy}>{item.why}</Text>
      </View>
      <View style={styles.quantityColumn}>
        <View style={styles.stepper}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Remove one ${item.name}`}
            onPress={() => onDecrement(item.name)}
            style={[styles.btnSmall, quantity === 0 && styles.disabledButton]}
            disabled={quantity === 0}
          >
            <Text style={styles.btnTxt}>-</Text>
          </TouchableOpacity>
          <Text style={styles.qtyTxt}>{quantity}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Add one ${item.name}`}
            onPress={() => onIncrement(item.name)}
            style={[styles.btnSmall, !canAdd && styles.disabledButton]}
            disabled={!canAdd}
          >
            <Text style={styles.btnTxt}>+</Text>
          </TouchableOpacity>
        </View>
        {!canAdd && <Text style={styles.budgetHint}>Budget limit reached</Text>}
      </View>
    </View>
  );
});

let _auth = null;
try {
  const fb = require("./firebaseConfig");
  _auth = fb.auth || null;
} catch (_) {}

// ─────────────────────────────────────────────────────────────
// PRICE RESOLVER — live prices (if found) → null
// ─────────────────────────────────────────────────────────────
function resolvePrice(itemName, liveMap) {
  const key = itemName.toLowerCase().trim();
  if (liveMap[key]) return liveMap[key];
  for (const [k, v] of Object.entries(liveMap)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// BUSINESS RECORDER → LIVE PRICES
// ─────────────────────────────────────────────────────────────
const PRICE_ARTICLE_URLS = [
  "https://www.brecorder.com/news/40449045/prices-of-food-items-remain-firm",
];

// names = keys the AI item names get matched against (lowercase)
// find  = phrase in the article; first "Rs" price after it (same sentence) is used
// re    = optional direct regex, group 1 (and optional group 2) = price (range → average)
const PRICE_RULES = [
  { names: ["chicken", "live chicken"],                find: /live chicken/i },
  { names: ["eggs", "egg", "farm eggs"],               find: /farm eggs/i },
  { names: ["beef", "cow meat", "beef boneless"],      re:   /without bone at Rs\s*([\d,]+)/i },
  { names: ["beef with bone"],                         re:   /with bone available at Rs\s*([\d,]+)/i },
  { names: ["mutton"],                                 find: /mutton/i },
  { names: ["sugar"],                                  find: /\bsugar\b/i },
  { names: ["flour", "atta", "wheat flour"],           find: /kilogramme flour (?:was )?selling/i },
  { names: ["roti"],                                   find: /\broti\b/i },

  { names: ["lemon"],                                  find: /\blemon\b/i },
  { names: ["green chilli", "green chili"],            find: /green chill?i/i },
  { names: ["tomato", "tomatoes"],                     find: /tomato/i },
  { names: ["onion", "onions"],                        find: /\bonion/i },
  { names: ["red potato"],                             find: /red potato/i },
  { names: ["white potato", "potato", "potatoes", "aloo"], find: /white potato/i },
  { names: ["peas", "matar"],                          find: /\bpeas\b/i },
  { names: ["arvi"],                                   find: /\barvi\b/i },
  { names: ["capsicum"],                               find: /capsicum/i },
  { names: ["turnip", "shalgam"],                      find: /turnip/i },
  { names: ["cucumber", "kheera"],                     find: /cucumber/i },
  { names: ["calabash", "bottle gourd", "lauki"],      find: /calabash/i },

  { names: ["rice", "sela rice", "good quality rice"], find: /good quality rice/i },
  { names: ["low quality rice"],                       find: /low quality rice/i },
  { names: ["broken rice", "toota rice"],              find: /toota rice/i },

  { names: ["dal mash", "mash dal", "urad dal"],       find: /dal mash/i },
  { names: ["dal masoor", "masoor dal", "masoor"],     find: /dal masoor/i },
  { names: ["dal chilka (black)", "black dal"],        find: /dal chilka \(black\)/i },
  { names: ["dal chilka (green)", "green dal"],        find: /dal chilka \(green\)/i },
  { names: ["moong dal", "mung dal", "moonge"],        find: /moonge/i },
  { names: ["dhoti dal"],                              find: /dhoti dal/i },
  { names: ["chana dal", "dal chana", "dal channa"],   find: /dal channa/i },
  { names: ["red bean", "red beans", "kidney beans", "rajma"], find: /red bean/i },
  { names: ["besan", "gram flour", "baisen"],          find: /gram flour/i },
  { names: ["white chana", "kabuli chana", "chickpeas", "chana"], find: /big-size white channa/i },
  { names: ["small white chana"],                      find: /small-size white channa/i },

  { names: ["apple", "apples"],                        find: /\bapple\b/i },
  { names: ["banana", "bananas"],                      find: /\bbanana\b/i },
  { names: ["guava", "gavua"],                         find: /gavua|guava/i },
  { names: ["grapes"],                                 find: /\bgrapes\b/i },
];

// "Rs150", "Rs 150", "Rs Rs600", "Rs100-150", "Rs2800 to Rs3000", "Rs280 and Rs300"
const PRICE_RE =
  /Rs\.?\s*(?:Rs\.?\s*)?(\d[\d,]*)(?:\s*(?:-|–|to|and)\s*(?:Rs\.?\s*)?(\d[\d,]*))?/i;

function priceFromMatch(a, b) {
  const lo = parseFloat(String(a).replace(/,/g, ""));
  const hi = b ? parseFloat(String(b).replace(/,/g, "")) : null;
  const val = hi && !isNaN(hi) ? (lo + hi) / 2 : lo;
  return val > 10 && val < 15000 ? val : null;
}

function htmlToText(html) {
  let t = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/\s+/g, " ");
  // keep only the article body
  const start = t.indexOf("PESHAWAR");
  const end   = t.indexOf("Copyright Business Recorder");
  if (start >= 0) t = t.slice(start, end > start ? end : undefined);
  return t;
}

function parseArticlePrices(text) {
  const map = {};
  const sentences = text.split(/\.\s+(?=[A-Z])/);

  for (const rule of PRICE_RULES) {
    let price = null;

    if (rule.re) {
      const m = text.match(rule.re);
      if (m) price = priceFromMatch(m[1], m[2]);
    } else {
      for (const s of sentences) {
        const hit = s.match(rule.find);
        if (!hit) continue;
        const after = s.slice(hit.index + hit[0].length);
        const pm = after.match(PRICE_RE);
        if (pm) {
          price = priceFromMatch(pm[1], pm[2]);
          if (price) break;
        }
      }
    }

    if (price) rule.names.forEach((n) => { if (!map[n]) map[n] = price; });
  }
  return map;
}

async function fetchLivePrices() {
  const map = {};
  for (const url of PRICE_ARTICLE_URLS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36",
          Accept: "text/html",
        },
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const html = await res.text();
      const found = parseArticlePrices(htmlToText(html));
      for (const [k, v] of Object.entries(found)) if (!map[k]) map[k] = v;
    } catch (_) {}
  }
  return map;
}

// ─────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────
export default function GroceryScreen() {
  const [budget, setBudget]               = useState("5000");
  const [familySize, setFamilySize]       = useState("3");
  const [selectedConditions, setSelectedConditions] = useState(["normal"]);
  const [loading, setLoading]             = useState(false);
  const [resultData, setResultData]       = useState([]);
  const [cart, setCart]                   = useState({});
  const [isCartExpanded, setIsCartExpanded] = useState(false);
  const [hasGenerated, setHasGenerated]   = useState(false);

  const liveMapRef = useRef({});

  useEffect(() => {
    let cancelled = false;
    fetchLivePrices()
      .then((map) => {
        if (!cancelled && Object.keys(map).length > 0) liveMapRef.current = map;
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Module 6 (Shopping) shows exactly this cart
  useEffect(() => {
    publishCart(cart, resultData);
  }, [cart, resultData]);

  const cartTotalValue = useMemo(() => calculateCartTotal(cart, resultData), [cart, resultData]);
  const selectedCartLines = useMemo(() => cartLines(cart, resultData), [cart, resultData]);

  const enteredBudget = Number(budget) || 0;
  const incrementItem = useCallback((name) => {
    setCart((current) => increment(current, resultData, name, enteredBudget));
  }, [resultData, enteredBudget]);
  const decrementItem = useCallback((name) => {
    setCart((current) => decrement(current, name));
  }, []);

  const clearCart = () => Alert.alert(
    "Clear cart?",
    "Remove all recommended quantities from your cart?",
    [
      { text: "Cancel", style: "cancel" },
      { text: "Clear cart", style: "destructive", onPress: () => setCart({}) },
    ]
  );

  const handleGenerate = async () => {
    setLoading(true);
    setCart({});
    let userEmail = "anonymous";
    try { userEmail = _auth?.currentUser?.email || "anonymous"; } catch (_) {}

    try {
      const priceMap = {};
      for (const food of FOOD_DB) {
        for (const name of [food.name, ...(food.aliases || [])]) {
          const livePrice = resolvePrice(name, liveMapRef.current);
          if (Number.isFinite(Number(livePrice)) && Number(livePrice) > 0) {
            priceMap[name] = Number(livePrice);
          }
        }
      }
      const result = buildGroceryList({
        budget,
        familySize,
        conditions: selectedConditions,
        priceMap,
      });
      setHasGenerated(true);
      setResultData(result.items);
      setCart(initCart(result.items));
      setIsCartExpanded(false);
      if (result.items.length > 0) {
        const plannedTotal = result.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        // Forecast sums each stored price; persist each line total while keeping the unit price too.
        const generatedItems = result.items.map((item) => ({
          ...item,
          unitPrice: item.price,
          price: item.price * item.quantity,
        }));
        await addDoc(collection(firestore, "grocery_recommendations"), {
          userEmail,
          userBudget: Number(budget),
          familyMembers: Number(familySize),
          dietCategory: conditionLabels(selectedConditions),
          conditions: selectedConditions,
          generatedItems,
          plannedTotal,
          source: "rule-engine",
          timestamp: serverTimestamp(),
        });
        Alert.alert("✅ Success", "Grocery list generated & saved!");
      }
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <>
            <Text style={styles.headerTitle}>AI Smart Grocery</Text>
            <View style={styles.inputBox}>
              <View style={styles.row}>
                <View style={styles.flex1}>
                  <Text style={styles.smallLabel}>Budget</Text>
                  <TextInput style={styles.field} keyboardType="numeric" value={budget} onChangeText={setBudget} />
                </View>
                <View style={[styles.flex1, { marginLeft: 10 }]}>
                  <Text style={styles.smallLabel}>Family</Text>
                  <TextInput style={styles.field} keyboardType="numeric" value={familySize} onChangeText={setFamilySize} />
                </View>
              </View>
              <View style={styles.conditionChips}>
                {CONDITION_OPTIONS.map(({ key, label }) => {
                  const selected = selectedConditions.includes(key);
                  const disabled = isChipDisabled(selectedConditions, key);
                  return (
                    <TouchableOpacity
                      key={key}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled }}
                      disabled={disabled}
                      onPress={() => setSelectedConditions((current) => toggleCondition(current, key))}
                      style={[
                        styles.conditionChip,
                        selected ? styles.conditionChipSelected : styles.conditionChipUnselected,
                        disabled && styles.conditionChipDisabled,
                      ]}
                    >
                      <Text style={selected ? styles.conditionChipTextSelected : styles.conditionChipText}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {selectedConditions.length === 0 && (
                <Text style={styles.dietHelper}>Select a diet preference</Text>
              )}
              <Button title={loading ? "Generating..." : "GENERATE UNIQUE LIST"} onPress={handleGenerate} disabled={loading || selectedConditions.length === 0} color="#556B2F" />
            </View>

            {loading && <ActivityIndicator size="large" color="#556B2F" style={{ margin: 20 }} />}
          </>
        }
        data={resultData}
        ListEmptyComponent={hasGenerated && !loading ? (
          <Text style={styles.emptyMessage}>No suitable foods fit this budget. Try increasing the budget or adjusting your selections.</Text>
        ) : null}
        keyExtractor={(item) => item.name}
        extraData={cart}
        renderItem={({ item }) => (
          <GroceryItemRow
            item={item}
            quantity={cart[item.name] || 0}
            canAdd={canIncrement(cart, resultData, item.name, enteredBudget)}
            onIncrement={incrementItem}
            onDecrement={decrementItem}
          />
        )}
        contentContainerStyle={{ paddingBottom: 180 }}
      />

      <View style={styles.cartDock}>
        {isCartExpanded && (
          <View style={styles.cartPanel}>
            <Text style={styles.cartPanelTitle}>Selected items</Text>
            {selectedCartLines.length === 0 ? (
              <Text style={styles.emptyCartText}>Your cart is empty.</Text>
            ) : (
              <FlatList
                data={selectedCartLines}
                keyExtractor={(line) => line.name}
                style={styles.cartLinesList}
                renderItem={({ item: line }) => (
                  <Text style={styles.cartLineText}>
                    {line.name} x {line.quantity} = {line.lineTotal.toFixed(2)} PKR
                  </Text>
                )}
              />
            )}
            <View style={styles.cartActions}>
              <Button title="Clear cart" onPress={clearCart} color="#9b2c2c" />
              <Button title="Reset to recommended" onPress={() => setCart(initCart(resultData))} color="#556B2F" />
            </View>
          </View>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ expanded: isCartExpanded }}
          onPress={() => setIsCartExpanded((expanded) => !expanded)}
          style={styles.cartSummaryBar}
        >
          <Text style={styles.cartSummaryText}>
            Items: {selectedCartLines.length}  |  Total: PKR {cartTotalValue.toFixed(2)}
          </Text>
          <Text style={styles.cartExpandText}>{isCartExpanded ? "Hide cart ▲" : "View cart ▼"}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: "#f4f7f6", padding: 15 },
  headerTitle:  { fontSize: 24, fontWeight: "bold", textAlign: "center", marginVertical: 15 },
  inputBox:     { backgroundColor: "#fff", padding: 15, borderRadius: 20, elevation: 4, marginBottom: 15 },
  row:          { flexDirection: "row" },
  flex1:        { flex: 1 },
  smallLabel:   { fontSize: 12, color: "#7f8c8d", marginBottom: 4 },
  field:        { backgroundColor: "#f1f2f6", padding: 10, borderRadius: 10, marginBottom: 10 },
  conditionChips: { flexDirection: "row", flexWrap: "wrap", marginBottom: 10 },
  conditionChip: { borderWidth: 1, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 12, marginRight: 8, marginBottom: 8 },
  conditionChipSelected: { backgroundColor: theme.gold, borderColor: theme.gold },
  conditionChipUnselected: { backgroundColor: "transparent", borderColor: theme.gold },
  conditionChipDisabled: { opacity: 0.4 },
  conditionChipText: { color: theme.ink },
  conditionChipTextSelected: { color: "#fff", fontWeight: "600" },
  dietHelper: { color: theme.muted, fontSize: 12, marginBottom: 8 },
  bold:         { fontWeight: "bold" },
  itemRow:      { backgroundColor: "#fff", padding: 15, borderRadius: 12, marginVertical: 5, flexDirection: "row", alignItems: "center", borderLeftWidth: 5, borderLeftColor: "#556B2F", elevation: 2 },
  itemRowDim:   { opacity: 0.45 },
  itemName:     { fontSize: 14, fontWeight: "bold" },
  itemPrice:    { fontSize: 13, color: "#556B2F", fontWeight: "bold" },
  itemWhy:      { fontSize: 12, color: "#6F7A70", marginTop: 3 },
  emptyMessage: { color: "#6F7A70", textAlign: "center", padding: 24, lineHeight: 20 },
  quantityColumn: { alignItems: "center", marginLeft: 8 },
  stepper:      { flexDirection: "row", alignItems: "center", backgroundColor: "#f1f2f6", borderRadius: 10, padding: 4 },
  btnSmall:     { width: 35, height: 35, backgroundColor: "#556B2F", justifyContent: "center", alignItems: "center", borderRadius: 8 },
  disabledButton: { opacity: 0.35 },
  budgetHint:   { color: "#9b2c2c", fontSize: 10, marginTop: 4, textAlign: "center", maxWidth: 112 },
  btnTxt:       { color: "#fff", fontSize: 20, fontWeight: "bold" },
  qtyTxt:       { marginHorizontal: 12, fontWeight: "bold" },
  cartDock:     { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 10 },
  cartPanel:    { backgroundColor: "#fff", marginHorizontal: 4, padding: 12, borderTopLeftRadius: 16, borderTopRightRadius: 16, elevation: 10 },
  cartPanelTitle: { fontSize: 16, fontWeight: "bold", marginBottom: 6 },
  cartLinesList: { maxHeight: 220 },
  cartLineText: { fontSize: 13, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: "#eee" },
  emptyCartText: { color: "#6F7A70", paddingVertical: 10 },
  cartActions:  { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  cartSummaryBar: { backgroundColor: theme.forest, minHeight: 58, paddingHorizontal: 16, paddingVertical: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between", elevation: 12 },
  cartSummaryText: { color: "#fff", fontSize: 14, fontWeight: "bold" },
  cartExpandText: { color: theme.gold, fontSize: 12, fontWeight: "bold" },
});
