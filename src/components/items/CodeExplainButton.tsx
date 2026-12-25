"use client";

import { Crown, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { explainCode } from "@/actions/ai";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAiAccessState } from "@/hooks/use-ai-access";
import { UPGRADE_PATH } from "@/lib/auth/routes";
import type { ExplainCodeInputValues } from "@/lib/validations/ai";

export const AI_PRO_REQUIRED_MESSAGE = "AI features require Pro subscription";
const REQUEST_ERROR = "Could not explain this code. Please try again.";

interface CodeExplainButtonProps {
  input: ExplainCodeInputValues;
  onExplained: (explanation: string) => void;
}

/**
 * "Explain" button for the code editor header. Pro users get Sparkles (spinner while
 * generating); free users get a Crown with a tooltip, and a click offers the upgrade page
 * without calling the model. Nothing shows until access is known.
 */
export function CodeExplainButton({ input, onExplained }: CodeExplainButtonProps) {
  const router = useRouter();
  const access = useAiAccessState();
  const [isPending, startTransition] = useTransition();

  if (access === "loading") return null;
  const isPro = access === "available";

  function handleClick() {
    if (isPending) return;
    if (!isPro) {
      toast.info(AI_PRO_REQUIRED_MESSAGE, {
        action: { label: "Upgrade", onClick: () => router.push(UPGRADE_PATH) },
      });
      return;
    }
    startTransition(async () => {
      try {
        const result = await explainCode(input);
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        onExplained(result.data.explanation);
      } catch {
        toast.error(REQUEST_ERROR);
      }
    });
  }

  const icon = isPending ? (
    <Loader2 className="animate-spin" aria-hidden />
  ) : isPro ? (
    <Sparkles className="text-prompt" aria-hidden />
  ) : (
    <Crown className="text-note" aria-hidden />
  );

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="text-neutral-300 hover:text-neutral-100"
            onClick={handleClick}
            aria-disabled={isPending || undefined}
            aria-busy={isPending || undefined}
          />
        }
      >
        {icon}
        {isPending ? "Explaining…" : "Explain"}
      </TooltipTrigger>
      <TooltipContent>{isPro ? "Explain this code with AI" : AI_PRO_REQUIRED_MESSAGE}</TooltipContent>
    </Tooltip>
  );
}
