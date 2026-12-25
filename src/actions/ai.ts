"use server";

import { normalizeSuggestedTags, requestAutoTags } from "@/lib/ai/auto-tags";
import { requestDescription } from "@/lib/ai/description";
import { requestExplanation } from "@/lib/ai/explain";
import { requestPromptOptimization } from "@/lib/ai/optimize-prompt";
import { getAiErrorLogDetails, getAiErrorMessage } from "@/lib/ai/errors";
import { getSessionUserId } from "@/lib/auth/session";
import { PRO_FEATURE_ERROR, hasProAccess } from "@/lib/billing/usage-limits";
import { checkRateLimit, getRateLimitMessage } from "@/lib/rate-limit";
import {
  autoTagInputSchema,
  descriptionInputSchema,
  explainCodeInputSchema,
  hasDescribableText,
  hasTaggableText,
  OPTIMIZE_PROMPT_MAX_CHARS,
  optimizePromptInputSchema,
  type AutoTagInputValues,
  type DescriptionInputValues,
  type ExplainCodeInputValues,
  type OptimizePromptInputValues,
} from "@/lib/validations/ai";
import type {
  AiAccessResult,
  AiFailure,
  AutoTagResult,
  DescriptionResult,
  ExplainCodeResult,
  OptimizePromptResult,
} from "@/types/ai";

const NOT_SIGNED_IN_ERROR = "You need to be signed in to do that.";
const ACCESS_CHECK_ERROR = "Could not check your plan. Please try again.";
const INVALID_INPUT_ERROR = "This item can't be tagged. Check its fields and try again.";
const NOTHING_TO_TAG_ERROR = "Add a title or some content first.";
const INVALID_DESCRIPTION_INPUT_ERROR = "Can't describe this item. Check its fields and try again.";
const NO_DESCRIPTION_ERROR = "Couldn't write a description for this item. Try adding more detail.";
const INVALID_EXPLAIN_INPUT_ERROR = "Only snippets and commands with content can be explained.";
const NO_EXPLANATION_ERROR = "Couldn't explain this code. Please try again.";
const INVALID_PROMPT_INPUT_ERROR = "Add some prompt text first.";
const PROMPT_TOO_LONG_ERROR = `This prompt is too long to optimize (${OPTIMIZE_PROMPT_MAX_CHARS.toLocaleString("en-US")} characters max).`;
const NO_OPTIMIZATION_ERROR = "Couldn't optimize this prompt. Please try again.";

type AccessCheck = { success: true; userId: string } | AiFailure;

/** Signed in, Pro (or gating off), then the AI rate limit. Fails closed if the plan can't be read. */
async function checkAiAccess(): Promise<AccessCheck> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR, code: "not_signed_in" };

  try {
    if (!(await hasProAccess(userId))) return { success: false, error: PRO_FEATURE_ERROR, code: "pro_required" };
  } catch (error) {
    console.error("AI access check failed", error);
    return { success: false, error: ACCESS_CHECK_ERROR, code: "unavailable" };
  }

  const limit = await checkRateLimit("ai", userId);
  if (!limit.success) return { success: false, error: getRateLimitMessage(limit.reset), code: "rate_limited" };
  return { success: true, userId };
}

/**
 * Suggests up to five tags for an item from its current form values (it may not be saved yet).
 * Pro only; nothing is stored, the user accepts or rejects each suggestion in the form.
 */
export async function generateAutoTags(input: AutoTagInputValues): Promise<AutoTagResult> {
  const access = await checkAiAccess();
  if (!access.success) return access;

  const parsed = autoTagInputSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: INVALID_INPUT_ERROR, code: "invalid_input" };
  if (!hasTaggableText(parsed.data)) return { success: false, error: NOTHING_TO_TAG_ERROR, code: "invalid_input" };

  try {
    const suggestions = await requestAutoTags(parsed.data);
    return { success: true, data: { tags: normalizeSuggestedTags(suggestions ?? [], parsed.data.tags) } };
  } catch (error) {
    console.error("AI tag suggestions failed", { userId: access.userId, ...getAiErrorLogDetails(error) });
    return { success: false, error: getAiErrorMessage(error), code: "unavailable" };
  }
}

/**
 * Writes a 1–2 sentence description from the item's current form values (it may not be saved
 * yet). Pro only; nothing is stored, the form puts it in the Description field.
 */
export async function generateDescription(input: DescriptionInputValues): Promise<DescriptionResult> {
  const access = await checkAiAccess();
  if (!access.success) return access;

  const parsed = descriptionInputSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: INVALID_DESCRIPTION_INPUT_ERROR, code: "invalid_input" };
  if (!hasDescribableText(parsed.data)) return { success: false, error: NOTHING_TO_TAG_ERROR, code: "invalid_input" };

  try {
    const description = await requestDescription(parsed.data);
    if (!description) return { success: false, error: NO_DESCRIPTION_ERROR, code: "unavailable" };
    return { success: true, data: { description } };
  } catch (error) {
    console.error("AI description failed", { userId: access.userId, ...getAiErrorLogDetails(error) });
    return { success: false, error: getAiErrorMessage(error), code: "unavailable" };
  }
}

/**
 * Explains a snippet's or command's code in ~200–300 words of Markdown. Pro only; nothing is
 * stored, the drawer shows it in the editor's Explain tab and regenerates it on each click.
 */
export async function explainCode(input: ExplainCodeInputValues): Promise<ExplainCodeResult> {
  const access = await checkAiAccess();
  if (!access.success) return access;

  const parsed = explainCodeInputSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: INVALID_EXPLAIN_INPUT_ERROR, code: "invalid_input" };

  try {
    const explanation = await requestExplanation(parsed.data);
    if (!explanation) return { success: false, error: NO_EXPLANATION_ERROR, code: "unavailable" };
    return { success: true, data: { explanation } };
  } catch (error) {
    console.error("AI code explanation failed", { userId: access.userId, ...getAiErrorLogDetails(error) });
    return { success: false, error: getAiErrorMessage(error), code: "unavailable" };
  }
}

/**
 * Refines a prompt where needed and lists what changed. Pro only; nothing is stored here, the
 * drawer asks the user and saves an accepted prompt with `savePromptContent`.
 */
export async function optimizePrompt(input: OptimizePromptInputValues): Promise<OptimizePromptResult> {
  const access = await checkAiAccess();
  if (!access.success) return access;

  const parsed = optimizePromptInputSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: INVALID_PROMPT_INPUT_ERROR, code: "invalid_input" };
  if (parsed.data.content.length > OPTIMIZE_PROMPT_MAX_CHARS) {
    return { success: false, error: PROMPT_TOO_LONG_ERROR, code: "invalid_input" };
  }

  try {
    const optimization = await requestPromptOptimization(parsed.data);
    if (!optimization) return { success: false, error: NO_OPTIMIZATION_ERROR, code: "unavailable" };
    return { success: true, data: optimization };
  } catch (error) {
    console.error("AI prompt optimization failed", { userId: access.userId, ...getAiErrorLogDetails(error) });
    return { success: false, error: getAiErrorMessage(error), code: "unavailable" };
  }
}

/** Whether the signed-in user may use AI features, for showing or hiding AI buttons. Display only. */
export async function getAiAccess(): Promise<AiAccessResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: true, data: { available: false } };
  try {
    return { success: true, data: { available: await hasProAccess(userId) } };
  } catch (error) {
    console.error("AI access lookup failed", error);
    return { success: false, error: ACCESS_CHECK_ERROR };
  }
}
