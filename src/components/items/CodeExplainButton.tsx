"use client";

import { toast } from "sonner";

import { explainCode } from "@/actions/ai";
import { AiHeaderButton } from "@/components/items/AiHeaderButton";
import type { ExplainCodeInputValues } from "@/lib/validations/ai";

interface CodeExplainButtonProps {
  input: ExplainCodeInputValues;
  onExplained: (explanation: string) => void;
}

/** "Explain" button for the code editor header (Crown for free users, see `AiHeaderButton`). */
export function CodeExplainButton({ input, onExplained }: CodeExplainButtonProps) {
  async function run() {
    const result = await explainCode(input);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    onExplained(result.data.explanation);
  }

  return (
    <AiHeaderButton
      label="Explain"
      pendingLabel="Explaining…"
      tooltip="Explain this code with AI"
      run={run}
      errorMessage="Could not explain this code. Please try again."
    />
  );
}
