import type { ActionFailure, ActionResult } from "@/types/action-result";

/** Why an AI action failed, so the UI can react without matching on message text. */
export type AiErrorCode = "not_signed_in" | "pro_required" | "rate_limited" | "invalid_input" | "unavailable";

export type AiFailure = ActionFailure & { code: AiErrorCode };

export type AutoTagResult = { success: true; data: { tags: string[] } } | AiFailure;

export type DescriptionResult = { success: true; data: { description: string } } | AiFailure;

export type ExplainCodeResult = { success: true; data: { explanation: string } } | AiFailure;

/** An optimized prompt; `unchanged` when it matches the original, so there's nothing to offer. */
export interface PromptOptimization {
  prompt: string;
  changes: string[];
  unchanged: boolean;
}

export type OptimizePromptResult = { success: true; data: PromptOptimization } | AiFailure;

export type AiAccessResult = ActionResult<{ available: boolean }>;
