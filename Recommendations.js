import React, { useState, useRef } from 'react';
import { 
  Text, View, StyleSheet, TextInput, TouchableOpacity, 
  ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Alert
} from 'react-native';

export default function App() {
  const [input, setInput] = useState('');
  const [chat, setChat] = useState([]);
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef();

  const API_KEY = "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";
  const MODEL_ID = "openai/gpt-oss-120b"; 

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { role: "user", content: input.trim() };
    setChat([...chat, userMessage]);
    setLoading(true);

    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: MODEL_ID,
          messages: [
            { 
              role: "system", 
              content: " You are a health assistant. ONLY respond to health conditions. For any other topic, say 'I only help with complete and clear  health queries.' Strict rules: 1. If the input is too vague or general (e.g. just 'pain', 'allergy', 'fever', 'headache' without specifics), do NOT give the full answer. Instead, ask ONE short clarifying question to identify the specific type or location (e.g. 'What sort of pain? Stomach pain or leg pain?' or 'What sort of allergy? Dust allergy or food allergy?'). Wait for the specific answer before proceeding. 2. Once the condition is specific and clear, give 1 exercise, 1 home remedy, things to avoid, and 1 meal recipe for relief. 3. NEVER suggest medicines. 4. Be very brief to save tokens." 
            },
            ...chat,
            userMessage
          ],
          max_tokens: 300, 
          temperature: 0.5
        })
      });

      const data = await response.json();

      if (data.choices && data.choices[0]) {
        setChat(prev => [...prev, data.choices[0].message]);
      } else {
        Alert.alert("Limit Reached");
      }
    } catch (error) {
      Alert.alert("Error", "Network issue.");
    } finally {
      setLoading(false);
      setInput('');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Health Advisor </Text>
      </View>

      <ScrollView 
        style={styles.chatContainer}
        ref={scrollViewRef}
        onContentSizeChange={() => scrollViewRef.current.scrollToEnd({ animated: true })}
      >
        {chat.length === 0 && (
          <Text style={styles.welcomeText}>Please Enter Your Current Health Condition</Text>
        )}
        {chat.map((msg, i) => (
          <View key={i} style={[styles.bubble, msg.role === 'user' ? styles.userBubble : styles.botBubble]}>
            <Text style={msg.role === 'user' ? styles.userText : styles.botText}>{msg.content}</Text>
          </View>
        ))}
        {loading && <ActivityIndicator color="#000" style={{ margin: 10 }} />}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.middleSection}>
        <View style={styles.inputCard}>
          <TextInput 
            value={input} 
            onChangeText={setInput} 
            placeholder="e.g. Back pain, Cough, Fever..." 
            style={styles.input}
            placeholderTextColor="#999"
          />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage} disabled={loading}>
            <Text style={styles.sendBtnText}>{loading ? "Checking..." : "GET ADVICE"}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      <View style={styles.bottomSpacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9' },
  header: { paddingTop: 50, paddingBottom: 20, backgroundColor: '#2e7d32', alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  chatContainer: { flex: 1, padding: 15 },
  welcomeText: { textAlign: 'center', color: '#888', marginTop: 20 },
  middleSection: { paddingHorizontal: 20, justifyContent: 'center' },
  inputCard: { backgroundColor: '#fff', padding: 15, borderRadius: 20, elevation: 5, shadowOpacity: 0.1 },
  input: { height: 45, borderBottomWidth: 1, borderBottomColor: '#eee', marginBottom: 15, fontSize: 16 },
  sendBtn: { backgroundColor: '#2e7d32', height: 45, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  sendBtnText: { color: '#fff', fontWeight: 'bold' },
  bubble: { padding: 12, borderRadius: 15, marginBottom: 10, maxWidth: '85%' },
  userBubble: { alignSelf: 'flex-end', backgroundColor: '#e1f5fe' },
  botBubble: { alignSelf: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee' },
  userText: { color: '#01579b' },
  botText: { color: '#333' },
  bottomSpacer: { flex: 0.4 }
});