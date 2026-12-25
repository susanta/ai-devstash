import OpenAI from "openai";

export const AI_BUSY_ERROR = "AI is busy right now. Please try again in a moment.";
export const AI_UNREACHABLE_ERROR = "Couldn't reach the AI service. Please try again.";
export const AI_UNAVAILABLE_ERROR = "AI features are unavailable right now.";

/**
 * A user-facing message for an error from the AI call. Never the provider's own message,
 * which can contain model names or project details.
 */
export function getAiErrorMessage(error: unknown): string {
  // Gemini: 429 RESOURCE_EXHAUSTED (quota) and 503 UNAVAILABLE (high demand).
  if (error instanceof OpenAI.RateLimitError || error instanceof OpenAI.InternalServerError) {
    return AI_BUSY_ERROR;
  }
  if (error instanceof OpenAI.APIConnectionError) return AI_UNREACHABLE_ERROR;
  // Bad key (Gemini returns 400), unknown model, missing key and anything else.
  return AI_UNAVAILABLE_ERROR;
}

/** Fields safe to log for an AI error: status and codes, never item content. */
export function getAiErrorLogDetails(error: unknown): Record<string, unknown> {
  if (error instanceof OpenAI.APIError) {
    // The SDK's error classes keep `name` as "Error", so log the class name.
    return { name: error.constructor.name, status: error.status, code: error.code, type: error.type };
  }
  return { name: error instanceof Error ? error.name : typeof error, message: error instanceof Error ? error.message : undefined };
}
