"use client";

import { explainCode } from "@/actions/ai";
import { AiHeaderButton } from "@/components/items/AiHeaderButton";
import type { ExplainCodeInputValues } from "@/lib/validations/ai";

interface CodeExplainButtonProps {
  input: ExplainCodeInputValues;
  onExplained: (explanation: string) => void;
}

/** "Explain" button for the code editor header (Crown for free users, see `AiHeaderButton`). */
export function CodeExplainButton({ input, onExplained }: CodeExplainButtonProps) {
  return (
    <AiHeaderButton
      label="Explain"
      pendingLabel="Explaining…"
      tooltip="Explain this code with AI"
      request={() => explainCode(input)}
      onSuccess={(data) => onExplained(data.explanation)}
      errorMessage="Could not explain this code. Please try again."
    />
  );
}
