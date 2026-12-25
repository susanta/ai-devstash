"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { optimizePrompt } from "@/actions/ai";
import { savePromptContent } from "@/actions/items";
import { AiHeaderButton } from "@/components/items/AiHeaderButton";
import { EditorCopyButton } from "@/components/items/EditorCopyButton";
import { MarkdownPreview, TabButton } from "@/components/items/MarkdownEditor";
import { Button } from "@/components/ui/button";
import type { PromptOptimization } from "@/types/ai";
import type { ItemDetail } from "@/types/item";

type View = "original" | "optimized";

const ALREADY_GOOD_MESSAGE = "Already looks good. No changes suggested.";
const SAVE_ERROR = "Could not save the prompt. Please try again.";

interface PromptContentViewProps {
  item: ItemDetail & { content: string };
  /** Called with the updated item once an optimized prompt is saved. */
  onSaved?: (item: ItemDetail) => void;
}

/**
 * A prompt item's content in the drawer read view: Markdown preview with Copy and the AI
 * "Optimize" button. An optimization shows as an Optimized tab with what changed, and the
 * user chooses to use it (saved as the item's content) or discard it.
 */
export function PromptContentView({ item, onSaved }: PromptContentViewProps) {
  const router = useRouter();
  const baseId = useId();
  const [optimization, setOptimization] = useState<PromptOptimization | null>(null);
  const [view, setView] = useState<View>("original");
  const [isSaving, startSaving] = useTransition();
  const activeView: View = optimization ? view : "original";
  const tabId = (v: View) => `${baseId}-${v}-tab`;
  const panelId = `${baseId}-panel`;

  async function runOptimize() {
    const result = await optimizePrompt({ title: item.title, content: item.content });
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    if (result.data.unchanged) {
      toast.success(ALREADY_GOOD_MESSAGE);
      return;
    }
    setOptimization(result.data);
    setView("optimized");
  }

  function discard() {
    setOptimization(null);
    setView("original");
  }

  function acceptOptimized() {
    if (!optimization) return;
    startSaving(async () => {
      try {
        const result = await savePromptContent(item.id, optimization.prompt);
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        toast.success("Prompt updated");
        onSaved?.(result.data);
        router.refresh();
      } catch {
        toast.error(SAVE_ERROR);
      }
    });
  }

  const shownText = activeView === "optimized" && optimization ? optimization.prompt : item.content;

  return (
    <div className="overflow-hidden rounded-lg border bg-[#1e1e1e]">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#2d2d2d] px-2 py-1.5">
        <div role="tablist" aria-label={`${item.title} content`} className="flex items-center gap-1">
          <TabButton
            id={tabId("original")}
            panelId={panelId}
            selected={activeView === "original"}
            onSelect={optimization ? () => setView("original") : undefined}
          >
            {optimization ? "Original" : "Preview"}
          </TabButton>
          {optimization && (
            <TabButton
              id={tabId("optimized")}
              panelId={panelId}
              selected={activeView === "optimized"}
              onSelect={() => setView("optimized")}
            >
              Optimized
            </TabButton>
          )}
        </div>
        <div className="flex items-center gap-1">
          <AiHeaderButton
            label="Optimize"
            pendingLabel="Optimizing…"
            tooltip="Optimize this prompt with AI"
            run={runOptimize}
            errorMessage="Could not optimize this prompt. Please try again."
          />
          <EditorCopyButton value={shownText} label="Copy prompt" />
        </div>
      </div>

      <div role="tabpanel" id={panelId} aria-labelledby={tabId(activeView)}>
        <div className="scrollbar-editor max-h-100 overflow-y-auto p-4">
          {activeView === "optimized" && optimization?.changes.length ? (
            <div className="mb-4 rounded-md border border-white/10 bg-white/[0.03] p-3">
              <p className="text-xs font-medium tracking-wider text-neutral-400 uppercase">What changed</p>
              <ul className="mt-2 space-y-1 text-sm text-neutral-200">
                {optimization.changes.map((change) => (
                  <li key={change} className="flex gap-2">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-prompt" aria-hidden />
                    <span>{change}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <MarkdownPreview value={shownText} />
        </div>

        {optimization && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 bg-[#2d2d2d] px-3 py-2">
            <p className="mr-auto text-xs text-neutral-400">Use the optimized prompt for this item?</p>
            <Button type="button" variant="ghost" size="sm" onClick={discard} disabled={isSaving}>
              Discard
            </Button>
            <Button type="button" size="sm" onClick={acceptOptimized} disabled={isSaving}>
              {isSaving ? "Saving…" : "Use optimized prompt"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
