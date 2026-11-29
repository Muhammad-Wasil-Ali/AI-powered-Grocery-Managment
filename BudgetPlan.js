import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  View, Text, TextInput, Button, FlatList, StyleSheet, Alert,
  ActivityIndicator, TouchableOpacity, SafeAreaView
} from "react-native";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { firestore } from "./firebaseConfig";
import { publishCart } from "./cartSync";
const { buildGroceryList } = require("./BudgetEngine");
const { getLivePrices } = require("./PriceService");
const { initCart, increment, decrement, cartTotal: calculateCartTotal, cartLines, canIncrement } = require("./CartLogic");
import { theme } from "./Theme";
import { explainList } from "./AIClient";
import { AI_ENABLED } from "./AIConfig";
import { PlanSummary, GroupedGroceryList, AskAIButton, AskAIModal } from "./GroceryUI";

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

let _auth = null;
try {
  const fb = require("./firebaseConfig");
  _auth = fb.auth || null;
} catch (_) {}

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
  const [priceMeta, setPriceMeta] = useState(null);
  const [planSummary, setPlanSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryConditions, setSummaryConditions] = useState(["normal"]);
  const [generationId, setGenerationId] = useState(0);
  const [isAskAIVisible, setIsAskAIVisible] = useState(false);
  const summaryRequest = useRef(0);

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
      const livePrices = await getLivePrices();
      setPriceMeta(livePrices.meta);
      const result = buildGroceryList({
        budget,
        familySize,
        conditions: selectedConditions,
        priceMap: livePrices.priceMap,
      });
      setHasGenerated(true);
      setResultData(result.items);
      setCart(initCart(result.items));
      setIsCartExpanded(false);
      const generatedConditions = [...selectedConditions];
      const requestId = ++summaryRequest.current;
      setSummaryConditions(generatedConditions);
      setPlanSummary(null);
      setSummaryLoading(true);
      setGenerationId((current) => current + 1);
      void explainList({ items: result.items, conditions: generatedConditions, familySize: Number(familySize) })
        .then((explanation) => { if (requestId === summaryRequest.current) setPlanSummary(explanation); })
        .catch(() => {
          if (requestId === summaryRequest.current) setPlanSummary({
            summary: `This list includes ${result.items.length} foods for your selected preferences.`,
            itemNotes: Object.fromEntries(result.items.map((item) => [item.name, item.why || "Included by the grocery rule engine."])),
            origin: "template",
          });
        })
        .finally(() => { if (requestId === summaryRequest.current) setSummaryLoading(false); });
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

  const listHeader = (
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
            {hasGenerated && priceMeta && (
              <Text style={styles.priceSourceCaption}>
                {priceMeta.origin === "live" || priceMeta.origin === "cache"
                  ? `Staple prices from WFP (${priceMeta.market || "Punjab"}, ${priceMeta.asOf ? new Date(`${priceMeta.asOf}-01T00:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "recent month"}). Other items use estimated prices.`
                  : "Live prices unavailable. Estimated prices used."}
              </Text>
            )}
            {hasGenerated && <PlanSummary
              items={resultData}
              conditions={CONDITION_OPTIONS.filter(({ key }) => summaryConditions.includes(key)).map(({ label }) => label)}
              familySize={familySize}
              summary={planSummary}
              loading={summaryLoading}
            />}
          </>
  );

  return (
    <SafeAreaView style={styles.container}>
      <GroupedGroceryList
        items={resultData}
        cart={cart}
        notes={planSummary?.itemNotes}
        canIncrement={(name) => canIncrement(cart, resultData, name, enteredBudget)}
        onIncrement={incrementItem}
        onDecrement={decrementItem}
        header={listHeader}
        emptyState={hasGenerated && !loading ? <Text style={styles.emptyMessage}>No suitable foods fit this budget. Try increasing the budget or adjusting your selections.</Text> : null}
      />

      {AI_ENABLED && hasGenerated && <AskAIButton onPress={() => setIsAskAIVisible(true)} />}
      {AI_ENABLED && <AskAIModal visible={isAskAIVisible} onClose={() => setIsAskAIVisible(false)} items={resultData} conditions={summaryConditions} generationId={generationId} />}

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
  priceSourceCaption: { fontSize: 11, color: "#6F7A70", marginTop: 8, marginBottom: 4, textAlign: "center" },
  emptyMessage: { color: "#6F7A70", textAlign: "center", padding: 24, lineHeight: 20 },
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
