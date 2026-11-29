export const GROQ_API_KEY =
  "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";
export const AI_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
export const AI_MODEL = "openai/gpt-oss-120b";
export const AI_ENABLED =
  GROQ_API_KEY.length > 20 && GROQ_API_KEY !== "PASTE_KEY_HERE";
export const AI_DISCLAIMER =
  "AI suggestions are general information, not medical advice.";
