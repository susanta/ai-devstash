import { Button } from "@/components/ui/button";

interface OptimizedPromptActionsProps {
  isSaving: boolean;
  onDiscard: () => void;
  onAccept: () => void;
}

/** Bar under an optimized prompt asking whether to use it for the item or discard it. */
export function OptimizedPromptActions({ isSaving, onDiscard, onAccept }: OptimizedPromptActionsProps) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 bg-[#2d2d2d] px-3 py-2">
      <p className="mr-auto text-xs text-neutral-400">Use the optimized prompt for this item?</p>
      <Button type="button" variant="ghost" size="sm" onClick={onDiscard} disabled={isSaving}>
        Discard
      </Button>
      <Button type="button" size="sm" onClick={onAccept} disabled={isSaving}>
        {isSaving ? "Saving…" : "Use optimized prompt"}
      </Button>
    </div>
  );
}
