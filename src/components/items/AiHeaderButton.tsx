"use client";

import { Crown } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { AiIcon } from "@/components/items/AiIcon";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAiAccessState } from "@/hooks/use-ai-access";
import { useAiRequest } from "@/hooks/use-ai-request";
import { UPGRADE_PATH } from "@/lib/auth/routes";
import type { ActionResult } from "@/types/action-result";

export const AI_PRO_REQUIRED_MESSAGE = "AI features require Pro subscription";

interface AiHeaderButtonProps<T> {
  label: string;
  pendingLabel: string;
  /** Tooltip for Pro users. */
  tooltip: string;
  /** Calls the AI action; a failed result shows its error, a thrown error shows `errorMessage`. */
  request: () => Promise<ActionResult<T>>;
  onSuccess: (data: T) => void;
  errorMessage: string;
}

/**
 * AI button for the dark editor headers ("Explain", "Optimize"). Pro users get Sparkles (spinner
 * while running); free users get a Crown with a tooltip, and a click offers the upgrade page
 * without calling the model. Nothing shows until access is known.
 */
export function AiHeaderButton<T>({
  label,
  pendingLabel,
  tooltip,
  request,
  onSuccess,
  errorMessage,
}: AiHeaderButtonProps<T>) {
  const router = useRouter();
  const access = useAiAccessState();
  const { isPending, run } = useAiRequest(errorMessage);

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
    run(request, onSuccess);
  }

  const icon = isPro || isPending ? <AiIcon pending={isPending} /> : <Crown className="text-note" aria-hidden />;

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
