"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { generateDescription } from "@/actions/ai";
import { Button } from "@/components/ui/button";
import { useAiAccess } from "@/hooks/use-ai-access";
import type { DescriptionInputValues } from "@/lib/validations/ai";

const REQUEST_ERROR = "Could not generate a description. Please try again.";

interface AiDescriptionButtonProps {
  /** The item as the form has it right now; read when the button is clicked. */
  getInput: () => DescriptionInputValues;
  /** True when there's a title, content, URL or file name to describe. */
  canGenerate: boolean;
  /** True when the Description field already has text, which the result replaces. */
  hasDescription: boolean;
  onGenerated: (description: string) => void;
  disabled?: boolean;
}

/**
 * "Generate" button beside the Description label that writes a 1–2 sentence description into the
 * field. Hidden for users without AI access (Pro only once gating is on).
 */
export function AiDescriptionButton({
  getInput,
  canGenerate,
  hasDescription,
  onGenerated,
  disabled = false,
}: AiDescriptionButtonProps) {
  const available = useAiAccess();
  const [isPending, startTransition] = useTransition();

  if (!available) return null;

  function handleGenerate() {
    startTransition(async () => {
      try {
        const result = await generateDescription(getInput());
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        onGenerated(result.data.description);
      } catch {
        toast.error(REQUEST_ERROR);
      }
    });
  }

  const title = !canGenerate
    ? "Add a title or some content first"
    : hasDescription
      ? "Generate description (replaces the current one)"
      : "Generate description";

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleGenerate}
      disabled={disabled || isPending || !canGenerate}
      aria-label="Generate description"
      aria-busy={isPending || undefined}
      title={title}
    >
      {isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles className="text-prompt" aria-hidden />}
      {isPending ? "Generating…" : "Generate"}
    </Button>
  );
}
