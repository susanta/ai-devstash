import OpenAI from "openai";

/** Gemini model used for AI features (free tier during development). */
export const AI_MODEL = "gemini-3.5-flash-lite";

/** Gemini's OpenAI-compatible endpoint, used with the standard `openai` SDK. */
export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";

let client: OpenAI | undefined;

/** Lazily created, cached AI client. Server code only; throws a clear error when the key is unset. */
export function getAiClient(): OpenAI {
  if (client) return client;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  client = new OpenAI({
    apiKey,
    baseURL: GEMINI_BASE_URL,
    maxRetries: 2, // retries 429 and 5xx, including Gemini's 503 "high demand"
    timeout: 20_000, // per attempt; the SDK default is 10 minutes
  });
  return client;
}
