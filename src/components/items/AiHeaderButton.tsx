"use client";

import { Crown, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAiAccessState } from "@/hooks/use-ai-access";
import { UPGRADE_PATH } from "@/lib/auth/routes";

export const AI_PRO_REQUIRED_MESSAGE = "AI features require Pro subscription";

interface AiHeaderButtonProps {
  label: string;
  pendingLabel: string;
  /** Tooltip for Pro users. */
  tooltip: string;
  /** Runs the AI action and handles its result; errors it throws show a generic toast. */
  run: () => Promise<void>;
  errorMessage: string;
}

/**
 * AI button for the dark editor headers ("Explain", "Optimize"). Pro users get Sparkles (spinner
 * while running); free users get a Crown with a tooltip, and a click offers the upgrade page
 * without calling the model. Nothing shows until access is known.
 */
export function AiHeaderButton({ label, pendingLabel, tooltip, run, errorMessage }: AiHeaderButtonProps) {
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
        await run();
      } catch {
        toast.error(errorMessage);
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
        {isPending ? pendingLabel : label}
      </TooltipTrigger>
      <TooltipContent>{isPro ? tooltip : AI_PRO_REQUIRED_MESSAGE}</TooltipContent>
    </Tooltip>
  );
}
