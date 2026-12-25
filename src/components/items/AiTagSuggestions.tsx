"use client";

import { Check, Loader2, Sparkles, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { generateAutoTags } from "@/actions/ai";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAiAccess } from "@/hooks/use-ai-access";
import type { AutoTagInputValues } from "@/lib/validations/ai";

const NO_SUGGESTIONS_MESSAGE = "No tag suggestions for this item. Try adding more detail.";
const REQUEST_ERROR = "Could not get tag suggestions. Please try again.";

interface AiTagSuggestionsProps {
  /** The item as the form has it right now; read when the button is clicked. */
  getInput: () => AutoTagInputValues;
  /** True when there's a title, description, content or URL to tag. */
  canSuggest: boolean;
  onAccept: (tag: string) => void;
  disabled?: boolean;
}

/**
 * "Suggest tags" button under the Tags field and the suggested tags, each with accept
 * and reject. Hidden for users without AI access (Pro only once gating is on).
 */
export function AiTagSuggestions({ getInput, canSuggest, onAccept, disabled = false }: AiTagSuggestionsProps) {
  const available = useAiAccess();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  if (!available) return null;

  function handleSuggest() {
    startTransition(async () => {
      try {
        const result = await generateAutoTags(getInput());
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        if (!result.data.tags.length) toast.info(NO_SUGGESTIONS_MESSAGE);
        setSuggestions(result.data.tags);
      } catch {
        toast.error(REQUEST_ERROR);
      }
    });
  }

  function remove(tag: string) {
    setSuggestions((current) => current.filter((suggestion) => suggestion !== tag));
  }

  function accept(tag: string) {
    onAccept(tag);
    remove(tag);
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleSuggest}
        disabled={disabled || isPending || !canSuggest}
        aria-busy={isPending || undefined}
        title={canSuggest ? undefined : "Add a title or some content first"}
      >
        {isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles className="text-prompt" aria-hidden />}
        {isPending ? "Suggesting…" : "Suggest tags"}
      </Button>

      {suggestions.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Suggested tags">
          {suggestions.map((tag) => (
            <li key={tag}>
              <Badge variant="outline" className="h-7 gap-0.5 pr-0.5 pl-2.5 text-sm">
                {tag}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => accept(tag)}
                  disabled={disabled}
                  aria-label={`Add tag ${tag}`}
                >
                  <Check aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => remove(tag)}
                  aria-label={`Dismiss tag ${tag}`}
                >
                  <X aria-hidden />
                </Button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
