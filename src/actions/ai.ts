"use server";

import { z } from "zod";

import { normalizeSuggestedTags, requestAutoTags } from "@/lib/ai/auto-tags";
import { requestDescription } from "@/lib/ai/description";
import { requestExplanation } from "@/lib/ai/explain";
import { requestPromptOptimization } from "@/lib/ai/optimize-prompt";
import { getAiErrorLogDetails, getAiErrorMessage } from "@/lib/ai/errors";
import { NOT_SIGNED_IN_ERROR } from "@/lib/actions/results";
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

const ACCESS_CHECK_ERROR = "Could not check your plan. Please try again.";
const INVALID_INPUT_ERROR = "This item can't be tagged. Check its fields and try again.";
const NO_ITEM_TEXT_ERROR = "Add a title or some content first.";
const INVALID_DESCRIPTION_INPUT_ERROR = "Can't describe this item. Check its fields and try again.";
const NO_DESCRIPTION_ERROR = "Couldn't write a description for this item. Try adding more detail.";
const INVALID_EXPLAIN_INPUT_ERROR = "Only snippets and commands with content can be explained.";
const NO_EXPLANATION_ERROR = "Couldn't explain this code. Please try again.";
const INVALID_PROMPT_INPUT_ERROR = "Add some prompt text first.";
const PROMPT_TOO_LONG_ERROR = `This prompt is too long to optimize (${OPTIMIZE_PROMPT_MAX_CHARS.toLocaleString("en-US")} characters max).`;
const NO_OPTIMIZATION_ERROR = "Couldn't optimize this prompt. Please try again.";
const NO_RESULT_ERROR = "The AI didn't return a result. Please try again.";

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

interface AiActionOptions<I, D> {
  schema: z.ZodType<I>;
  invalidError: string;
  /** Extra input check after parsing; a message refuses the request as invalid input. */
  precheck?: (data: I) => string | null;
  /** Calls the model; null means it gave nothing usable. */
  request: (data: I) => Promise<D | null>;
  emptyError?: string;
  logLabel: string;
}

/**
 * The shared AI action pipeline: access check (session, Pro, rate limit), input validation, then
 * the model call. Errors are logged without the user's content and shown as friendly messages.
 */
async function runAiAction<I, D>(
  input: unknown,
  options: AiActionOptions<I, D>,
): Promise<{ success: true; data: D } | AiFailure> {
  const access = await checkAiAccess();
  if (!access.success) return access;

  const parsed = options.schema.safeParse(input);
  if (!parsed.success) return { success: false, error: options.invalidError, code: "invalid_input" };
  const precheckError = options.precheck?.(parsed.data);
  if (precheckError) return { success: false, error: precheckError, code: "invalid_input" };

  try {
    const data = await options.request(parsed.data);
    if (data === null) return { success: false, error: options.emptyError ?? NO_RESULT_ERROR, code: "unavailable" };
    return { success: true, data };
  } catch (error) {
    console.error(options.logLabel, { userId: access.userId, ...getAiErrorLogDetails(error) });
    return { success: false, error: getAiErrorMessage(error), code: "unavailable" };
  }
}

/**
 * Suggests up to five tags for an item from its current form values (it may not be saved yet).
 * Pro only; nothing is stored, the user accepts or rejects each suggestion in the form.
 */
export async function generateAutoTags(input: AutoTagInputValues): Promise<AutoTagResult> {
  return runAiAction(input, {
    schema: autoTagInputSchema,
    invalidError: INVALID_INPUT_ERROR,
    precheck: (data) => (hasTaggableText(data) ? null : NO_ITEM_TEXT_ERROR),
    request: async (data) => ({ tags: normalizeSuggestedTags((await requestAutoTags(data)) ?? [], data.tags) }),
    logLabel: "AI tag suggestions failed",
  });
}

/**
 * Writes a 1–2 sentence description from the item's current form values (it may not be saved
 * yet). Pro only; nothing is stored, the form puts it in the Description field.
 */
export async function generateDescription(input: DescriptionInputValues): Promise<DescriptionResult> {
  return runAiAction(input, {
    schema: descriptionInputSchema,
    invalidError: INVALID_DESCRIPTION_INPUT_ERROR,
    precheck: (data) => (hasDescribableText(data) ? null : NO_ITEM_TEXT_ERROR),
    request: async (data) => {
      const description = await requestDescription(data);
      return description ? { description } : null;
    },
    emptyError: NO_DESCRIPTION_ERROR,
    logLabel: "AI description failed",
  });
}

/**
 * Explains a snippet's or command's code in ~200–300 words of Markdown. Pro only; nothing is
 * stored, the drawer shows it in the editor's Explain tab and regenerates it on each click.
 */
export async function explainCode(input: ExplainCodeInputValues): Promise<ExplainCodeResult> {
  return runAiAction(input, {
    schema: explainCodeInputSchema,
    invalidError: INVALID_EXPLAIN_INPUT_ERROR,
    request: async (data) => {
      const explanation = await requestExplanation(data);
      return explanation ? { explanation } : null;
    },
    emptyError: NO_EXPLANATION_ERROR,
    logLabel: "AI code explanation failed",
  });
}

/**
 * Refines a prompt where needed and lists what changed. Pro only; nothing is stored here, the
 * drawer asks the user and saves an accepted prompt with `savePromptContent`.
 */
export async function optimizePrompt(input: OptimizePromptInputValues): Promise<OptimizePromptResult> {
  return runAiAction(input, {
    schema: optimizePromptInputSchema,
    invalidError: INVALID_PROMPT_INPUT_ERROR,
    precheck: (data) => (data.content.length > OPTIMIZE_PROMPT_MAX_CHARS ? PROMPT_TOO_LONG_ERROR : null),
    request: requestPromptOptimization,
    emptyError: NO_OPTIMIZATION_ERROR,
    logLabel: "AI prompt optimization failed",
  });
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
