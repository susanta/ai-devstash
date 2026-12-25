import { Loader2, Sparkles } from "lucide-react";

/** Hint on AI form buttons that are disabled because there's nothing to work from yet. */
export const AI_NEEDS_TEXT_HINT = "Add a title or some content first";

/** Purple Sparkles for AI buttons, or a spinner while the request runs. */
export function AiIcon({ pending }: { pending: boolean }) {
  return pending ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles className="text-prompt" aria-hidden />;
}
