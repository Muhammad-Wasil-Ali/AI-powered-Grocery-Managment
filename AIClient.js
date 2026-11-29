import { AI_ENDPOINT, AI_MODEL, AI_ENABLED, GROQ_API_KEY } from "./AIConfig.js";
import clinicalData from "./ClinicalData.js";
import clinicalEngine from "./ClinicalEngine.js";

const FOOD_DB = clinicalData.FOOD_DB;
const { isFoodAllowed } = clinicalEngine;
const REFUSAL = "I can't answer that safely. Please ask your doctor or dietitian.";
const UNAVAILABLE = "AI assistant is not available right now.";
const cache = new Map();
const unsafeMedicalWords = /\b(?:cure|cures|cured|diagnose|diagnosed|diagnosis|prescribe|prescribed|prescription|insulin|dosage)\b/i;
const unsafeMedicalPhrases = /\b(?:heal your|treat your (?:diabetes|cholesterol|blood pressure)|treats diabetes|stop taking|replace your medication|instead of medication)\b/i;
const warningContext = /\b(?:avoid|limit|reduce|skip|cut down|less|not|don['’]t|without|low in)\b/i;
const recommendedFoodLead = /\b(?:add|include|choose|try|recommend)\s+(?:(?:the|some|more)\s+)?/i;
const extendedTryLead = /\btry\s+(?:adding|including|eating|choosing)\s+(?:(?:the|some|more)\s+)?/i;
const quantityRecommendationLead = /\beat\s+more\s+(?:of\s+)?/i;
const swapRecommendationLead = /\b(?:swap\s+to|replace\s+with)\s+(?:(?:the|some)\s+)?/i;

function containsWholeFoodName(text, phrase) {
  const escaped = String(phrase).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "i").test(text);
}

function logSafetyRule(rule) {
  if (typeof __DEV__ !== "undefined" && __DEV__ && typeof console !== "undefined") {
    console.log(`[AI safety] ${rule}`);
  }
}

function matchedSafetyRule(text, conditions = []) {
  const value = String(text || "");
  if (unsafeMedicalWords.test(value)) return "medical-claim word";
  if (unsafeMedicalPhrases.test(value)) return "medical-claim phrase";
  for (const food of FOOD_DB) {
    if (isFoodAllowed(food.name, conditions).allowed) continue;
    const names = [food.name, ...(food.aliases || [])];
    const sentences = value.match(/[^.!?]+[.!?]?/g) || [value];
    for (const sentence of sentences) {
      if (warningContext.test(sentence)) continue;
      if (!names.some((name) => containsWholeFoodName(sentence, name))) continue;
      const leads = [recommendedFoodLead, extendedTryLead, quantityRecommendationLead, swapRecommendationLead];
      if (leads.some((lead) => names.some((name) => {
        const escaped = String(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const suffix = new RegExp(`^\\s*(?:(?:the|some|more)\\s+)?${escaped}(?=$|[^a-z0-9])`, "i");
        const action = sentence.match(lead);
        return action ? suffix.test(sentence.slice(action.index + action[0].length)) : false;
      }))) return "blocked-food recommendation";
    }
  }
  return null;
}

export function isSafeAIText(text, conditions = []) {
  const rule = matchedSafetyRule(text, conditions);
  if (rule) logSafetyRule(rule);
  return !rule;
}

export async function callAI({ messages, json = false, enabled = AI_ENABLED, apiKey = GROQ_API_KEY, fetchImpl = globalThis.fetch } = {}) {
  if (!enabled || !apiKey || apiKey === "PASTE_KEY_HERE" || typeof fetchImpl !== "function") return { ok: false, text: "" };
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 20000) : null;
  try {
    const response = await fetchImpl(AI_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: AI_MODEL, messages, max_tokens: 500, temperature: 0.3, ...(json ? { response_format: { type: "json_object" } } : {}) }),
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!response.ok) return { ok: false, text: "" };
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    return typeof text === "string" && text.trim() ? { ok: true, text: text.trim() } : { ok: false, text: "" };
  } catch (_) {
    return { ok: false, text: "" };
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

function templateExplanation(items, conditions, familySize) {
  const groups = new Set(items.map((item) => item.group).filter(Boolean)).size;
  const selected = conditions.length ? conditions.join(", ") : "your selected preferences";
  const summary = `This list was selected for ${selected} and includes ${items.length} foods across ${groups} food groups for a family of ${familySize}. The notes explain why each food appears in the rule-engine list.`;
  return { summary, itemNotes: Object.fromEntries(items.map((item) => [item.name, item.why || "Included by the grocery rule engine."])), origin: "template" };
}

function limitWords(text, maxWords) {
  return String(text || "").trim().split(/\s+/).slice(0, maxWords).join(" ");
}

function limitSentences(text, maxSentences) {
  const sentences = String(text || "").trim().match(/[^.!?]+[.!?]?/g) || [];
  return sentences.slice(0, maxSentences).join("").trim();
}

export async function explainList({ items = [], conditions = [], familySize = 1, aiEnabled = AI_ENABLED, apiKey = GROQ_API_KEY, fetchImpl } = {}) {
  const cacheKey = JSON.stringify([items.map(({ name, quantity }) => [name, quantity]), conditions]);
  if (cache.has(cacheKey)) return cache.get(cacheKey);
  const fallback = templateExplanation(items, conditions, familySize);
  if (!aiEnabled) { cache.set(cacheKey, fallback); return fallback; }
  const ranked = [...items].sort((a, b) => (b.healthScore || 0) - (a.healthScore || 0)).slice(0, 40);
  const messages = [
    { role: "system", content: "You explain a grocery list already chosen by a clinical rule engine. Never add, remove, or substitute items. Give no diagnosis, dosage, or medication advice. Use plain English. Reply only as JSON: {\"summary\": string (max 3 sentences), \"itemNotes\": {\"<exact item name>\": string (max 15 words)}}." },
    { role: "user", content: JSON.stringify({ conditions, familySize, items: ranked.map(({ name, group, quantity, unit, why }) => ({ name, group, quantity, unit, why })) }) },
  ];
  const response = await callAI({ messages, json: true, enabled: aiEnabled, apiKey, fetchImpl });
  if (response.ok) {
    try {
      const parsed = JSON.parse(response.text);
      const validNames = new Set(items.map((item) => item.name));
      const notes = {};
      for (const [name, note] of Object.entries(parsed.itemNotes || {})) {
        if (validNames.has(name) && typeof note === "string" && isSafeAIText(note, conditions)) notes[name] = limitWords(note, 15);
      }
      if (typeof parsed.summary === "string" && parsed.summary.trim() && isSafeAIText(parsed.summary, conditions)) {
        const result = { summary: limitSentences(parsed.summary, 3), itemNotes: { ...fallback.itemNotes, ...notes }, origin: "ai" };
        cache.set(cacheKey, result);
        return result;
      }
    } catch (_) { /* Use the safe local explanation. */ }
  }
  cache.set(cacheKey, fallback);
  return fallback;
}

export function buildAlternatives(items = [], conditions = []) {
  const existing = new Set(items.map((item) => String(item.name).toLowerCase()));
  return FOOD_DB.filter((food) => !existing.has(food.name.toLowerCase()) && isFoodAllowed(food.name, conditions).allowed)
    .slice(0, 15).map(({ name, group }) => ({ name, group }));
}

export async function askAboutList({ question, history = [], items = [], conditions = [], aiEnabled = AI_ENABLED, apiKey = GROQ_API_KEY, fetchImpl } = {}) {
  if (!aiEnabled) return { reply: UNAVAILABLE, origin: "unavailable" };
  const alternatives = buildAlternatives(items, conditions);
  const messages = [
    { role: "system", content: `Answer only about this grocery list and its selected conditions. Use no more than 120 words and plain English. Give no diagnosis, dosage, or medication advice; direct medical questions to ask your doctor or dietitian. Suggest swaps only from the supplied alternatives. Never invent prices. List: ${JSON.stringify(items.slice(0, 40).map(({ name, group, quantity, unit }) => ({ name, group, quantity, unit })))}. Alternatives: ${JSON.stringify(alternatives)}. Conditions: ${conditions.join(", ")}.` },
    ...history.slice(-6).filter((message) => ["user", "assistant"].includes(message.role)).map(({ role, content }) => ({ role, content: String(content).slice(0, 1000) })),
    { role: "user", content: String(question || "").slice(0, 300) },
  ];
  const response = await callAI({ messages, enabled: aiEnabled, apiKey, fetchImpl });
  if (!response.ok) return { reply: UNAVAILABLE, origin: "unavailable" };
  return isSafeAIText(response.text, conditions)
    ? { reply: response.text, origin: "ai" }
    : { reply: REFUSAL, origin: "ai" };
}

export { REFUSAL, UNAVAILABLE };
