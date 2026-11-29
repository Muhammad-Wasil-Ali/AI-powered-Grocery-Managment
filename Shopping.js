/**
 * Shopping.js - Module 6
 * ======================
 * - Shows the items the logged-in user has in the cart of the Grocery module (Module 2) RIGHT NOW,
 *   with quantities, line totals and the cart total (nothing added → empty cart)
 * - "Share / Copy Cart" button (built-in Share sheet: Copy, WhatsApp, Notes ...)
 * - Buttons that open FoodPanda, Daraz and Attock Online in the phone browser
 *
 * Needs ./cartSync.js (Module 2 publishes its cart there). No extra packages are needed.
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Linking,
  Alert,
  Share,
} from "react-native";
import { getCurrentCart, subscribeCart } from "./cartSync";

// --------------------------------------------------------------
// Online platforms
// --------------------------------------------------------------
const PLATFORMS = [
  {
    id: "foodpanda",
    name: "FoodPanda Groceries",
    subtitle: "foodpanda.pk",
    emoji: "🐼",
    color: "#D70F64",
    url: "https://www.foodpanda.pk/",
  },
  {
    id: "daraz",
    name: "Daraz Mart",
    subtitle: "daraz.pk",
    emoji: "🛍️",
    color: "#FF6B00",
    url: "https://www.daraz.pk/",
  },
  {
    id: "attock",
    name: "Attock Online",
    subtitle: "attock.online",
    emoji: "📍",
    color: "#27ae60",
    url: "https://attock.online/",
  },
];

// --------------------------------------------------------------
// Helpers
// --------------------------------------------------------------
const pad2 = (n) => String(n).padStart(2, "0");

export function formatDateTime(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}  ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function buildCartText(items) {
  const totalQty = items.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const lines = items.map((i) => `• ${i.name} x${i.qty} - Rs. ${i.lineTotal}${i.est ? " (est.)" : ""}`).join("\n");
  const note = items.some((i) => i.est) ? "\n(est.) = estimated price" : "";
  return `My Grocery Cart (NutriGuide Pakistan)\n\n${lines}\n\nItems: ${totalQty}\nCart total: Rs. ${totalPrice}${note}`;
}

// --------------------------------------------------------------
// Component
// --------------------------------------------------------------
export default function Shopping({ navigation }) {
  const [items, setItems] = useState([]);
  const [updatedText, setUpdatedText] = useState("");

  // Reads the cart the logged-in user has in Module 2 at this moment.
  const loadCart = useCallback(() => {
    const cart = getCurrentCart();
    setItems(cart.items);
    setUpdatedText(cart.updatedMs ? formatDateTime(cart.updatedMs) : "");
  }, []);

  // Load when the screen opens, on every focus, and instantly whenever Module 2's cart changes.
  useEffect(() => {
    loadCart();
    const unsubscribe = subscribeCart(loadCart);
    let removeFocus = null;
    if (navigation && typeof navigation.addListener === "function") {
      removeFocus = navigation.addListener("focus", loadCart);
    }
    return () => {
      unsubscribe();
      if (typeof removeFocus === "function") removeFocus();
    };
  }, [navigation, loadCart]);

  const totalQty = items.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.lineTotal, 0);

  const shareCart = async () => {
    if (items.length === 0) {
      Alert.alert("Your cart is empty", "Add items to your cart in the Grocery module first.");
      return;
    }
    try {
      await Share.share({ message: buildCartText(items) });
    } catch (err) {
      Alert.alert("Could not share the cart", err.message);
    }
  };

  const openLink = async (url, name) => {
    try {
      await Linking.openURL(url);
    } catch (_) {
      Alert.alert("Error", `Could not open ${name}.`);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.heading}>🛍️ Order Groceries</Text>
        <Text style={s.headingSub}>Check the items in your cart, then choose a platform</Text>

        {/* Cart */}
        <View style={s.card}>
          <View style={s.cardRow}>
            <Text style={s.cardTitle}>🛒 Your Cart</Text>
            <TouchableOpacity onPress={loadCart}>
              <Text style={s.refresh}>↻ Refresh</Text>
            </TouchableOpacity>
          </View>
          {!!updatedText && items.length > 0 && <Text style={s.dateText}>Last updated: {updatedText}</Text>}

          {items.length > 0 ? (
            <>
              {items.map((item, i) => (
                <View key={`${item.name}-${i}`} style={s.itemRow}>
                  <View style={s.itemInfo}>
                    <Text style={s.itemName}>{item.name}</Text>
                    {!!item.price && <Text style={s.itemUnit}>{item.price} each{item.est ? "  (est.)" : ""}</Text>}
                  </View>
                  <Text style={s.itemQty}>x{item.qty}</Text>
                  <Text style={s.itemPrice}>Rs. {item.lineTotal}</Text>
                </View>
              ))}
              <View style={s.totalRow}>
                <Text style={s.totalLabel}>Items in cart</Text>
                <Text style={s.totalValue}>{totalQty}</Text>
              </View>
              <View style={s.totalRowLast}>
                <Text style={s.totalLabel}>Cart total</Text>
                <Text style={s.totalValue}>Rs. {totalPrice}</Text>
              </View>
              <TouchableOpacity style={s.shareBtn} onPress={shareCart}>
                <Text style={s.shareBtnText}>📤 Share / Copy Cart</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={s.emptyText}>
              Your cart is empty.{"\n"}
              Open the Grocery module, generate a list and add items with the + button. They will appear here.
            </Text>
          )}
        </View>

        {/* Platforms */}
        <Text style={s.sectionTitle}>🌐 Online Platforms</Text>
        <Text style={s.sectionSub}>Tap a platform to open its website</Text>

        {PLATFORMS.map((p) => (
          <TouchableOpacity
            key={p.id}
            style={[s.row, { borderLeftColor: p.color }]}
            onPress={() => openLink(p.url, p.name)}
            activeOpacity={0.75}
          >
            <Text style={s.platformEmoji}>{p.emoji}</Text>
            <View style={s.rowLeft}>
              <Text style={s.rowName}>{p.name}</Text>
              <Text style={s.rowSub}>{p.subtitle}</Text>
            </View>
            <View style={[s.openBtn, { backgroundColor: p.color }]}>
              <Text style={s.openBtnText}>Open →</Text>
            </View>
          </TouchableOpacity>
        ))}

        <Text style={s.footer}>
          💡 Tip: tap "Share / Copy Cart", choose Copy (or send it to yourself on WhatsApp), then open a platform and
          order the same items.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f4f7f6" },
  scroll: { padding: 20, paddingBottom: 60 },
  heading: { fontSize: 26, fontWeight: "bold", color: "#556B2F", textAlign: "center", marginBottom: 2 },
  headingSub: { fontSize: 12, color: "#95a5a6", textAlign: "center", marginBottom: 20 },

  card: { backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 20, elevation: 3 },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  cardTitle: { fontSize: 15, fontWeight: "bold", color: "#2c3e50" },
  refresh: { fontSize: 13, fontWeight: "bold", color: "#556B2F" },
  dateText: { fontSize: 11, color: "#95a5a6", marginBottom: 8 },

  itemRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 0.5, borderColor: "#f0f0f0" },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, color: "#2c3e50", fontWeight: "600" },
  itemUnit: { fontSize: 11, color: "#95a5a6", marginTop: 2 },
  itemQty: { fontSize: 14, fontWeight: "bold", color: "#2c3e50", marginHorizontal: 12 },
  itemPrice: { fontSize: 14, fontWeight: "bold", color: "#556B2F", minWidth: 72, textAlign: "right" },

  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
  totalRowLast: { flexDirection: "row", justifyContent: "space-between", paddingTop: 4 },
  totalLabel: { fontSize: 14, fontWeight: "bold", color: "#2c3e50" },
  totalValue: { fontSize: 14, fontWeight: "bold", color: "#556B2F" },

  shareBtn: { backgroundColor: "#556B2F", borderRadius: 10, padding: 12, alignItems: "center", marginTop: 14 },
  shareBtnText: { color: "#fff", fontWeight: "bold", fontSize: 14 },

  emptyText: { fontSize: 13, color: "#95a5a6", textAlign: "center", lineHeight: 22, paddingVertical: 10 },

  sectionTitle: { fontSize: 17, fontWeight: "bold", color: "#2c3e50", marginBottom: 6, marginTop: 4 },
  sectionSub: { fontSize: 12, color: "#95a5a6", marginBottom: 14 },

  row: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
    borderLeftWidth: 5,
  },
  platformEmoji: { fontSize: 28, marginRight: 14 },
  rowLeft: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: "bold", color: "#2c3e50" },
  rowSub: { fontSize: 12, color: "#7f8c8d", marginTop: 3 },

  openBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  openBtnText: { color: "#fff", fontWeight: "bold", fontSize: 13 },

  footer: { fontSize: 12, color: "#95a5a6", textAlign: "center", marginTop: 20, lineHeight: 18 },
});