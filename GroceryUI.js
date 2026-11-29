import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { theme } from "./Theme.js";
import { AI_DISCLAIMER } from "./AIConfig.js";
import { askAboutList } from "./AIClient.js";

const GROUP_ICONS = { grain: "🌾", bakery: "🌾", legume: "🫘", vegetable: "🥬", fruit: "🍎", dairy: "🥛", egg: "🥚", poultry: "🍗", meat: "🍗", fish: "🐟", protein: "🍗", fat: "🫒", oil: "🫒", nuts: "🥜", sweetener: "🍯" };
const SUGGESTIONS = ["Is this list good for my conditions?", "Suggest lighter swaps", "What can I cook with this?"];

export const PlanSummary = memo(function PlanSummary({ items, conditions, familySize, summary, loading }) {
  const groups = new Set(items.map((item) => item.group).filter(Boolean)).size;
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.cardTitle}>Your plan</Text>
      <View style={styles.chipRow}>{conditions.map((condition) => <View key={condition} style={styles.conditionPill}><Text style={styles.pillText}>{condition}</Text></View>)}</View>
      <View style={styles.tileRow}>
        {[ ["Items", items.length], ["Food groups", groups], ["Family size", familySize] ].map(([label, value]) => (
          <View key={label} style={styles.tile}><Text style={styles.tileValue}>{value}</Text><Text style={styles.tileLabel}>{label}</Text></View>
        ))}
      </View>
      <View style={styles.summaryTextRow}>{loading && <ActivityIndicator size="small" color={theme.primary} />}<Text style={styles.summaryText}>{summary?.summary || "Preparing a short explanation of your grocery plan…"}</Text></View>
      <View style={styles.badge}><Text style={styles.badgeText}>{loading ? "Smart summary" : summary?.origin === "ai" ? "AI summary" : "Smart summary"}</Text></View>
      <Text style={styles.disclaimer}>{AI_DISCLAIMER}</Text>
    </View>
  );
});

const GroceryRow = memo(function GroceryRow({ item, quantity, note, canAdd, onIncrement, onDecrement }) {
  return (
    <View style={[styles.itemRow, quantity === 0 && styles.dimmed]}>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>{item.unit} · {item.price} PKR each{item.priceSource === "estimate" ? " · est." : ""}</Text>
        {!!note && <Text style={styles.itemNote} numberOfLines={1}>{note}</Text>}
      </View>
      <View style={styles.quantityColumn}>
        <View style={styles.stepper}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Remove one ${item.name}`} onPress={() => onDecrement(item.name)} disabled={quantity === 0} style={[styles.stepButton, quantity === 0 && styles.stepDisabled]}><Text style={styles.stepText}>−</Text></TouchableOpacity>
          <Text style={styles.quantity}>{quantity}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Add one ${item.name}`} onPress={() => onIncrement(item.name)} disabled={!canAdd} style={[styles.stepButton, !canAdd && styles.stepDisabled]}><Text style={styles.stepText}>+</Text></TouchableOpacity>
        </View>
        {!canAdd && <Text style={styles.budgetLimit}>Budget limit reached</Text>}
      </View>
    </View>
  );
});

export const GroupedGroceryList = memo(function GroupedGroceryList({ items, cart, notes = {}, canIncrement, onIncrement, onDecrement, header, emptyState }) {
  const [query, setQuery] = useState("");
  const [openGroups, setOpenGroups] = useState([]);
  const groups = useMemo(() => {
    const map = new Map();
    items.forEach((item) => {
      const group = item.group || "Other";
      if (!map.has(group)) map.set(group, []);
      map.get(group).push(item);
    });
    return [...map.entries()];
  }, [items]);
  useEffect(() => { setOpenGroups(groups.slice(0, 2).map(([name]) => name)); setQuery(""); }, [groups]);
  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return groups.flatMap(([group, groupItems]) => {
      const matching = normalized ? groupItems.filter((item) => item.name.toLowerCase().includes(normalized)) : groupItems;
      if (normalized && matching.length === 0) return [];
      const open = normalized ? true : openGroups.includes(group);
      return [{ type: "header", group, count: matching.length, open }, ...(open ? matching.map((item) => ({ type: "item", item })) : [])];
    });
  }, [groups, query, openGroups]);
  const renderRow = ({ item: row }) => row.type === "header" ? (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${row.open ? "Collapse" : "Expand"} ${row.group}, ${row.count} items`} accessibilityState={{ expanded: row.open }} onPress={() => setOpenGroups((current) => current.includes(row.group) ? current.filter((g) => g !== row.group) : [...current, row.group])} style={styles.groupHeader}>
      <Text style={styles.groupIcon}>{GROUP_ICONS[row.group] || "🍽️"}</Text><Text style={styles.groupName}>{row.group}</Text><Text style={styles.groupCount}>{row.count}</Text><Text style={styles.chevron}>{row.open ? "⌄" : "›"}</Text>
    </TouchableOpacity>
  ) : <GroceryRow item={row.item} quantity={cart[row.item.name] || 0} note={notes[row.item.name] || row.item.why} canAdd={canIncrement(row.item.name)} onIncrement={onIncrement} onDecrement={onDecrement} />;
  return <FlatList
    data={rows}
    keyExtractor={(row) => row.type === "header" ? `group:${row.group}` : `food:${row.item.name}`}
    renderItem={renderRow}
    ListHeaderComponent={<>{header}<TextInput accessibilityLabel="Search foods by name" placeholder="Search foods" placeholderTextColor={theme.muted} value={query} onChangeText={setQuery} style={styles.search} clearButtonMode="while-editing" /></>}
    ListEmptyComponent={query ? <Text style={styles.emptyText}>No foods match “{query}”. Try another search.</Text> : emptyState}
    contentContainerStyle={styles.listContent}
    keyboardShouldPersistTaps="handled"
  />;
});

export function AskAIButton({ onPress }) {
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ask AI about your grocery list" onPress={onPress} style={styles.askButton}><Text style={styles.askButtonText}>✦ Ask AI</Text></TouchableOpacity>;
}

export function AskAIModal({ visible, onClose, items, conditions, generationId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [waiting, setWaiting] = useState(false);
  const activeGeneration = useRef(generationId);
  useEffect(() => { activeGeneration.current = generationId; setMessages([]); setInput(""); setWaiting(false); }, [generationId]);
  const send = async (raw) => {
    const question = String(raw || input).trim().slice(0, 300);
    if (!question || waiting) return;
    const prior = messages;
    const requestGeneration = generationId;
    setMessages((current) => [...current, { role: "user", content: question }]);
    setInput(""); setWaiting(true);
    const response = await askAboutList({ question, history: prior, items, conditions });
    if (activeGeneration.current !== requestGeneration) return;
    setMessages((current) => [...current, { role: "assistant", content: response.reply }]);
    setWaiting(false);
  };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.modalRoot}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close AI assistant" style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.keyboardArea}>
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetTitleRow}><Text style={styles.sheetTitle}>Ask about your list</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close AI assistant" onPress={onClose} style={styles.closeButton}><Text style={styles.closeText}>×</Text></TouchableOpacity></View>
          <FlatList
            style={styles.chatList}
            data={messages}
            keyExtractor={(_, index) => `message-${index}`}
            ListHeaderComponent={messages.length ? null : <View style={styles.suggestions}>{SUGGESTIONS.map((suggestion) => <TouchableOpacity key={suggestion} accessibilityRole="button" accessibilityLabel={suggestion} onPress={() => send(suggestion)} style={styles.suggestion}><Text style={styles.suggestionText}>{suggestion}</Text></TouchableOpacity>)}</View>}
            renderItem={({ item }) => <View style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.aiBubble]}><Text style={[styles.bubbleText, item.role === "user" && styles.userBubbleText]}>{item.content}</Text></View>}
            ListFooterComponent={waiting ? <View style={[styles.bubble, styles.aiBubble, styles.typing]}><ActivityIndicator size="small" color={theme.primary} /><Text style={styles.bubbleText}>Thinking…</Text></View> : null}
          />
          <View style={styles.inputRow}><TextInput accessibilityLabel="Ask a question about your list" placeholder="Ask about these foods…" value={input} onChangeText={setInput} maxLength={300} editable={!waiting} style={styles.chatInput} returnKeyType="send" onSubmitEditing={() => send()} /><TouchableOpacity accessibilityRole="button" accessibilityLabel="Send question" disabled={waiting || !input.trim()} onPress={() => send()} style={[styles.sendButton, (waiting || !input.trim()) && styles.sendDisabled]}><Text style={styles.sendText}>Send</Text></TouchableOpacity></View>
          <Text style={styles.disclaimer}>{AI_DISCLAIMER}</Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  summaryCard: { backgroundColor: theme.card, borderRadius: 18, padding: 15, marginBottom: 14, borderWidth: 1, borderColor: theme.border },
  cardTitle: { color: theme.ink, fontSize: 18, fontWeight: "700", marginBottom: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", marginBottom: 10 },
  conditionPill: { backgroundColor: theme.sageLight, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, marginRight: 6, marginBottom: 5 },
  pillText: { color: theme.ink, fontSize: 12 },
  tileRow: { flexDirection: "row", marginHorizontal: -4 },
  tile: { flex: 1, backgroundColor: "#fff", borderRadius: 12, padding: 9, marginHorizontal: 4, alignItems: "center" },
  tileValue: { color: theme.primaryDark, fontSize: 18, fontWeight: "700" }, tileLabel: { color: theme.muted, fontSize: 11, textAlign: "center" },
  summaryTextRow: { flexDirection: "row", alignItems: "center", marginTop: 12 }, summaryText: { color: theme.ink, fontSize: 13, lineHeight: 19, flex: 1, marginLeft: 6 },
  badge: { alignSelf: "flex-start", backgroundColor: theme.sageLight, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, marginTop: 9 }, badgeText: { color: theme.primaryDark, fontSize: 11, fontWeight: "700" },
  disclaimer: { color: theme.muted, fontSize: 10, marginTop: 8 },
  search: { minHeight: 46, borderWidth: 1, borderColor: theme.border, borderRadius: 12, backgroundColor: theme.card, paddingHorizontal: 13, marginBottom: 10, color: theme.ink },
  groupHeader: { minHeight: 48, backgroundColor: theme.sageLight, borderRadius: 12, marginVertical: 4, paddingHorizontal: 12, flexDirection: "row", alignItems: "center" },
  groupIcon: { fontSize: 19, marginRight: 9 }, groupName: { color: theme.ink, fontSize: 15, fontWeight: "700", flex: 1, textTransform: "capitalize" }, groupCount: { color: theme.muted, fontSize: 12, marginRight: 12 }, chevron: { color: theme.primaryDark, fontSize: 24, width: 28, textAlign: "center" },
  itemRow: { backgroundColor: theme.card, borderRadius: 12, borderWidth: 1, borderColor: theme.border, padding: 12, marginVertical: 4, flexDirection: "row", alignItems: "center" }, dimmed: { opacity: 0.45 }, itemInfo: { flex: 1 }, itemName: { color: theme.ink, fontSize: 14, fontWeight: "700" }, itemPrice: { color: theme.primaryDark, fontSize: 12, fontWeight: "600", marginTop: 3 }, itemNote: { color: theme.muted, fontSize: 11, marginTop: 4 },
  quantityColumn: { alignItems: "center", marginLeft: 8 }, stepper: { flexDirection: "row", alignItems: "center", backgroundColor: "#F0EEE7", borderRadius: 10, padding: 3 }, stepButton: { width: 44, height: 44, borderRadius: 8, backgroundColor: theme.primary, alignItems: "center", justifyContent: "center" }, stepDisabled: { opacity: 0.35 }, stepText: { color: "#fff", fontSize: 22, fontWeight: "600" }, quantity: { minWidth: 32, textAlign: "center", color: theme.ink, fontWeight: "700" }, budgetLimit: { color: theme.error, fontSize: 9, marginTop: 3, textAlign: "center", maxWidth: 112 },
  listContent: { paddingBottom: 180 }, emptyText: { color: theme.muted, textAlign: "center", padding: 22, lineHeight: 20 },
  askButton: { position: "absolute", right: 17, bottom: 76, zIndex: 9, minHeight: 48, borderRadius: 24, backgroundColor: theme.gold, paddingHorizontal: 18, alignItems: "center", justifyContent: "center", elevation: 5 }, askButtonText: { color: theme.ink, fontWeight: "700", fontSize: 14 },
  modalRoot: { flex: 1, justifyContent: "flex-end" }, backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.38)" }, keyboardArea: { justifyContent: "flex-end" }, sheet: { backgroundColor: theme.cream, height: "82%", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 10, paddingBottom: Platform.OS === "ios" ? 22 : 12 }, sheetHandle: { alignSelf: "center", width: 42, height: 4, borderRadius: 2, backgroundColor: theme.border, marginBottom: 9 }, sheetTitleRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 }, sheetTitle: { color: theme.ink, fontSize: 19, fontWeight: "700", flex: 1 }, closeButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" }, closeText: { color: theme.muted, fontSize: 28 }, chatList: { flex: 1 }, suggestions: { paddingVertical: 8 }, suggestion: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", borderRadius: 18, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.card, paddingHorizontal: 12, marginVertical: 4 }, suggestionText: { color: theme.ink, fontSize: 12 }, bubble: { maxWidth: "88%", borderRadius: 16, padding: 11, marginVertical: 5 }, userBubble: { alignSelf: "flex-end", backgroundColor: theme.primary }, aiBubble: { alignSelf: "flex-start", backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border }, bubbleText: { color: theme.ink, fontSize: 13, lineHeight: 18 }, userBubbleText: { color: "#fff" }, typing: { flexDirection: "row", alignItems: "center", gap: 7 }, inputRow: { flexDirection: "row", alignItems: "center", marginTop: 8 }, chatInput: { flex: 1, minHeight: 46, borderWidth: 1, borderColor: theme.border, borderRadius: 14, backgroundColor: "#fff", paddingHorizontal: 12, color: theme.ink }, sendButton: { minWidth: 64, minHeight: 44, marginLeft: 8, borderRadius: 12, backgroundColor: theme.primary, alignItems: "center", justifyContent: "center" }, sendDisabled: { opacity: 0.45 }, sendText: { color: "#fff", fontWeight: "700" },
});
