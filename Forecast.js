import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  SafeAreaView,
} from "react-native";
import { collection, query, where, getDocs } from "firebase/firestore";
import { firestore, auth } from "./firebaseConfig";
import { forecastNextMonth, nextMonthKey, isInflationStale } from "./BudgetForecast";
import {
  INFLATION_AS_OF,
  INFLATION_STALE_AFTER_MONTHS,
} from "./ForecastConfig";

const pad2 = (n) => String(n).padStart(2, "0");

export function toYYYYMM(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function toYYYYMMDD(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function toDateTime(date) {
  return `${date.toLocaleDateString()} · ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}

export function formatPKR(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return Math.round(n).toLocaleString("en-PK");
}

function parsePrice(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function listCost(data) {
  if (Number.isFinite(Number(data.plannedTotal)) && data.plannedTotal !== null && data.plannedTotal !== "") {
    return Number(data.plannedTotal);
  }
  if (Array.isArray(data.generatedItems)) {
    return data.generatedItems.reduce((total, item) => {
      if (!item || typeof item !== "object") return total + parsePrice(item);
      return total + parsePrice(item.price) * Math.max(0, Number(item.quantity) || 1);
    }, 0);
  }
  return Number(data.userBudget) || 0;
}

function getTimestamp(data) {
  const ts = data?.timestamp;
  try {
    if (ts && typeof ts.toDate === "function") return ts.toDate();
    if (ts && typeof ts.seconds === "number") return new Date(ts.seconds * 1000);
    if (ts) {
      const date = new Date(ts);
      if (Number.isFinite(date.getTime())) return date;
    }
  } catch (_) {}
  return new Date(0);
}

function monthLabel(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function describeDiet(data) {
  const conditions = Array.isArray(data.conditions) ? data.conditions : [];
  if (conditions.length) return conditions.map((condition) => condition[0].toUpperCase() + condition.slice(1)).join(", ");
  return data.dietCategory || "Diet preference not recorded";
}

export default function BudgetForecast() {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [monthlyLists, setMonthlyLists] = useState([]);
  const [error, setError] = useState("");
  const [forecastError, setForecastError] = useState("");
  const [forecast, setForecast] = useState(null);
  const [targetMonth, setTargetMonth] = useState("");
  const [expandedListId, setExpandedListId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    setMonthlyLists([]);
    setForecast(null);
    try {
      const email = auth?.currentUser?.email || "";
      if (!email) throw new Error("You are not logged in. Please log in and try again.");
      const q = query(collection(firestore, "grocery_recommendations"), where("userEmail", "==", email));
      const snap = await getDocs(q);
      const lists = snap.docs.map((doc) => {
        const data = doc.data();
        const timestamp = getTimestamp(data);
        const month = toYYYYMM(timestamp);
        return {
          id: doc.id,
          month,
          timestamp: timestamp.getTime(),
          dateTime: toDateTime(timestamp),
          budget: listCost(data),
          diet: describeDiet(data),
          familySize: Number(data.familyMembers) || 0,
          items: Array.isArray(data.generatedItems) ? data.generatedItems : [],
        };
      });
      setMonthlyLists(lists.sort((a, b) => b.timestamp - a.timestamp));
    } catch (err) {
      setError(err?.message || "Could not load your monthly lists.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const generateForecast = async () => {
    if (!monthlyLists.length || generating) return;
    setGenerating(true);
    setForecastError("");
    setForecast(null);
    await new Promise((resolve) => setTimeout(resolve, 80));
    try {
      const latestMonth = monthlyLists[0].month;
      const nextMonth = nextMonthKey(latestMonth);
      const latestBudgetByMonth = new Map();
      monthlyLists.forEach((entry) => {
        if (!latestBudgetByMonth.has(entry.month)) latestBudgetByMonth.set(entry.month, entry.budget);
      });
      const nextForecast = forecastNextMonth({
        monthlyBudgets: Array.from(latestBudgetByMonth, ([month, budget]) => ({ month, budget })),
        targetMonth: nextMonth,
      });
      setTargetMonth(nextMonth);
      setForecast(nextForecast);
    } catch (_) {
      setForecastError("Could not calculate the forecast. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const toggleExpanded = useCallback((id) => {
    setExpandedListId((currentId) => currentId === id ? null : id);
  }, []);

  const nowMonth = toYYYYMM(new Date());
  const inflationIsStale = isInflationStale(INFLATION_AS_OF, nowMonth, INFLATION_STALE_AFTER_MONTHS);
  const rows = [];
  let previousMonth = null;
  const seenMonths = new Set();
  monthlyLists.forEach((entry) => {
    if (entry.month !== previousMonth) {
      rows.push({ type: "month", month: entry.month, key: `month:${entry.month}` });
      previousMonth = entry.month;
    }
    const isNewest = !seenMonths.has(entry.month);
    seenMonths.add(entry.month);
    rows.push({ type: "list", entry, isNewest, key: entry.id });
  });

  const renderHeader = () => (
    <View>
      <Text style={st.title}>📊 Monthly Budget Forecast</Text>
      <TouchableOpacity
        style={[st.generateButton, (generating || loading || !!error || !monthlyLists.length) && st.buttonDisabled]}
        onPress={generateForecast}
        disabled={generating || loading || !!error || !monthlyLists.length}
      >
        <Text style={st.buttonText}>Next month forecast</Text>
      </TouchableOpacity>
      {generating && <View style={st.calculating}><ActivityIndicator size="small" color="#556B2F" /><Text style={st.calculatingText}>Calculating forecast…</Text></View>}
      {loading && <ActivityIndicator size="large" color="#556B2F" style={st.loading} />}
      {!!error && (
        <View style={st.errorCard}>
          <Text style={st.errorText}>{error}</Text>
          <TouchableOpacity style={st.retryButton} onPress={loadData} disabled={loading}>
            <Text style={st.buttonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
      {!loading && !error && !monthlyLists.length && <Text style={st.emptyText}>Generate a grocery list first.</Text>}
      {forecast && (
        <>
          <View style={st.forecastCard}>
            <Text style={st.forecastTitle}>Next month forecast</Text>
            <Text style={st.forecastMonth}>{monthLabel(targetMonth)}</Text>
            <Text style={st.forecastValue}>PKR {formatPKR(forecast.forecast)}</Text>
            <Text style={st.confidence}>Confidence: {forecast.confidence}</Text>
          </View>
          {forecast.confidence === "low" && <Text style={st.notice}>Based on only 1 month of history; the forecast becomes more reliable as you save more monthly lists.</Text>}
          {inflationIsStale && <Text style={st.staleNotice}>Inflation figure may be outdated (as of {INFLATION_AS_OF}).</Text>}
        </>
      )}
    </View>
  );

  const renderFooter = () => (
    <View>
      {!!forecastError && <Text style={st.errorText}>{forecastError}</Text>}
    </View>
  );

  return (
    <SafeAreaView style={st.safe}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={({ item }) => item.type === "month" ? (
          <Text style={st.monthHeading}>{monthLabel(item.month)}</Text>
        ) : (
          <MonthlyListCard
            entry={item.entry}
            isNewest={item.isNewest}
            expanded={expandedListId === item.entry.id}
            onToggle={toggleExpanded}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        contentContainerStyle={st.scroll}
        initialNumToRender={10}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f4f7f6" },
  scroll: { padding: 20, paddingBottom: 60 },
  title: { fontSize: 24, fontWeight: "bold", textAlign: "center", color: "#556B2F", marginBottom: 16 },
  loading: { marginTop: 20 },
  card: { backgroundColor: "#fff", borderRadius: 14, padding: 16, marginBottom: 16, elevation: 3 },
  forecastCard: { backgroundColor: "#556B2F", borderRadius: 16, padding: 24, alignItems: "center", marginBottom: 12, elevation: 4 },
  forecastTitle: { fontSize: 18, fontWeight: "bold", color: "#fff" },
  forecastMonth: { fontSize: 15, color: "#e8efdf", marginTop: 8 },
  forecastValue: { fontSize: 30, fontWeight: "bold", color: "#fff", marginTop: 6 },
  confidence: { color: "#e8efdf", marginTop: 6, textTransform: "capitalize" },
  notice: { color: "#6f5b2b", backgroundColor: "#fbf3df", padding: 10, borderRadius: 8, marginBottom: 12, lineHeight: 19 },
  staleNotice: { color: "#7f6a32", fontSize: 12, marginBottom: 12 },
  listCard: { backgroundColor: "#fff", borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  monthHeading: { color: "#2c3e50", fontWeight: "bold", fontSize: 18, marginTop: 16, marginBottom: 4 },
  monthHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  monthTitle: { color: "#2c3e50", fontWeight: "bold", fontSize: 15 },
  monthBudget: { color: "#556B2F", fontWeight: "bold", fontSize: 15 },
  monthMeta: { color: "#66736b", fontSize: 12, marginTop: 5 },
  expandHint: { color: "#556B2F", fontSize: 12, marginTop: 6 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderColor: "#f0f0f0", paddingVertical: 8 },
  itemName: { color: "#344139", flex: 1 },
  itemQuantity: { color: "#66736b", marginLeft: 8 },
  usedBadge: { color: "#536c2e", backgroundColor: "#e8efdf", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, fontSize: 10, overflow: "hidden" },
  emptyText: { color: "#526158", textAlign: "center", lineHeight: 21 },
  errorCard: { backgroundColor: "#fbeae7", borderRadius: 12, padding: 16, alignItems: "center" },
  errorText: { color: "#a93226", textAlign: "center", lineHeight: 20 },
  retryButton: { backgroundColor: "#556B2F", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, marginTop: 12 },
  generateButton: { backgroundColor: "#556B2F", borderRadius: 12, padding: 15, alignItems: "center", marginBottom: 16 },
  buttonDisabled: { opacity: 0.5 },
  calculating: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  calculatingText: { color: "#556B2F", marginLeft: 8 },
  buttonText: { color: "#fff", fontWeight: "bold" },
});

const MonthlyListCard = React.memo(function MonthlyListCard({ entry, isNewest, expanded, onToggle }) {
  return (
    <View style={st.listCard}>
      <TouchableOpacity onPress={() => onToggle(entry.id)}>
        <View style={st.monthHeader}>
          <Text style={st.monthTitle}>{entry.dateTime}</Text>
          {isNewest && <Text style={st.usedBadge}>Used for forecast</Text>}
        </View>
        <Text style={st.monthBudget}>PKR {formatPKR(entry.budget)}</Text>
        <Text style={st.monthMeta}>{entry.diet} · Family: {entry.familySize || "—"} · Items: {entry.items.length}</Text>
        <Text style={st.expandHint}>{expanded ? "Hide items" : "Show items"}</Text>
      </TouchableOpacity>
      {expanded && entry.items.map((item, index) => (
        <View key={`${item?.name || "item"}-${index}`} style={st.itemRow}>
          <Text style={st.itemName}>{item?.name || "Grocery item"}</Text>
          <Text style={st.itemQuantity}>Qty: {item?.quantity ?? 1}</Text>
        </View>
      ))}
    </View>
  );
});
