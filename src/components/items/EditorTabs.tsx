"use client";

import { TabButton } from "@/components/items/TabButton";

export interface EditorTab<V extends string> {
  value: V;
  label: string;
}

interface EditorTabsProps<V extends string> {
  tabs: readonly EditorTab<V>[];
  active: V;
  /** Without it the tabs only show which view is on (there's nothing to switch to). */
  onSelect?: (value: V) => void;
  ariaLabel: string;
  tabId: (value: V) => string;
  panelId: (value: V) => string;
}

/** Tab list for the dark editor headers (Write/Preview, Code/Explain, Original/Optimized). */
export function EditorTabs<V extends string>({ tabs, active, onSelect, ariaLabel, tabId, panelId }: EditorTabsProps<V>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="flex items-center gap-1">
      {tabs.map((tab) => (
        <TabButton
          key={tab.value}
          id={tabId(tab.value)}
          panelId={panelId(tab.value)}
          selected={active === tab.value}
          onSelect={onSelect && (() => onSelect(tab.value))}
        >
          {tab.label}
        </TabButton>
      ))}
    </div>
  );
}
