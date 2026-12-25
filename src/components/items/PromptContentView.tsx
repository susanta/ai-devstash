"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { optimizePrompt } from "@/actions/ai";
import { savePromptContent } from "@/actions/items";
import { AiHeaderButton } from "@/components/items/AiHeaderButton";
import { EditorCopyButton } from "@/components/items/EditorCopyButton";
import { EditorFrame } from "@/components/items/EditorFrame";
import { EditorTabs, type EditorTab } from "@/components/items/EditorTabs";
import { MarkdownPreview } from "@/components/items/MarkdownPreview";
import { OptimizedPromptActions } from "@/components/items/OptimizedPromptActions";
import { PromptChangesList } from "@/components/items/PromptChangesList";
import { useEditorTabIds } from "@/hooks/use-editor-tab-ids";
import type { PromptOptimization } from "@/types/ai";
import type { ItemDetail } from "@/types/item";

type View = "original" | "optimized";

const PREVIEW_TABS: readonly EditorTab<View>[] = [{ value: "original", label: "Preview" }];
const COMPARE_TABS: readonly EditorTab<View>[] = [
  { value: "original", label: "Original" },
  { value: "optimized", label: "Optimized" },
];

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
  const { tabId, panelId } = useEditorTabIds();
  const [optimization, setOptimization] = useState<PromptOptimization | null>(null);
  const [view, setView] = useState<View>("original");
  const [isSaving, startSaving] = useTransition();
  const activeView: View = optimization ? view : "original";

  function showOptimization(result: PromptOptimization) {
    if (result.unchanged) {
      toast.success(ALREADY_GOOD_MESSAGE);
      return;
    }
    setOptimization(result);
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

  const showOptimized = activeView === "optimized" && optimization !== null;
  const shownText = showOptimized ? optimization.prompt : item.content;

  return (
    <EditorFrame
      header={
        <>
          <EditorTabs
            tabs={optimization ? COMPARE_TABS : PREVIEW_TABS}
            active={activeView}
            onSelect={optimization ? setView : undefined}
            ariaLabel={`${item.title} content`}
            tabId={tabId}
            panelId={() => panelId()}
          />
          <div className="flex items-center gap-1">
            <AiHeaderButton
              label="Optimize"
              pendingLabel="Optimizing…"
              tooltip="Optimize this prompt with AI"
              request={() => optimizePrompt({ title: item.title, content: item.content })}
              onSuccess={showOptimization}
              errorMessage="Could not optimize this prompt. Please try again."
            />
            <EditorCopyButton value={shownText} label="Copy prompt" />
          </div>
        </>
      }
    >
      <div role="tabpanel" id={panelId()} aria-labelledby={tabId(activeView)}>
        <div className="scrollbar-editor max-h-100 overflow-y-auto p-4">
          {showOptimized && <PromptChangesList changes={optimization.changes} />}
          <MarkdownPreview value={shownText} />
        </div>
        {optimization && (
          <OptimizedPromptActions isSaving={isSaving} onDiscard={discard} onAccept={acceptOptimized} />
        )}
      </div>
    </EditorFrame>
  );
}
