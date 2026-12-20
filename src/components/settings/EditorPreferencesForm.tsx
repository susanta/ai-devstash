"use client";

import { useId, type ReactNode } from "react";

import { useEditorPreferences } from "@/components/settings/EditorPreferencesProvider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEME_LABELS,
  EDITOR_THEMES,
} from "@/lib/editor-preferences";

interface PreferenceRowProps {
  label: string;
  description: string;
  htmlFor: string;
  children: ReactNode;
}

function PreferenceRow({ label, description, htmlFor, children }: PreferenceRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="grid gap-1">
        <Label htmlFor={htmlFor}>{label}</Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

interface PreferenceSelectProps<T extends string | number> {
  id: string;
  value: T;
  options: readonly T[];
  formatLabel: (option: T) => string;
  onChange: (value: T) => void;
}

function PreferenceSelect<T extends string | number>({
  id,
  value,
  options,
  formatLabel,
  onChange,
}: PreferenceSelectProps<T>) {
  return (
    <Select
      value={value}
      items={options.map((option) => ({ value: option, label: formatLabel(option) }))}
      onValueChange={(next) => {
        if (next !== null && next !== value) onChange(next as T);
      }}
    >
      <SelectTrigger id={id} className="w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {formatLabel(option)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function EditorPreferencesSkeleton() {
  return (
    <div className="grid gap-4" aria-hidden>
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  );
}

/** Code editor preferences; every change applies at once and auto-saves. */
export function EditorPreferencesForm() {
  const { preferences, isLoaded, loadError, reload, updatePreference } = useEditorPreferences();
  const id = useId();

  if (loadError) {
    return (
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">{loadError}</p>
        <Button variant="outline" size="sm" onClick={reload}>
          Try again
        </Button>
      </div>
    );
  }

  if (!isLoaded) return <EditorPreferencesSkeleton />;

  return (
    <div className="divide-y">
      <PreferenceRow label="Font size" description="Text size in the code editor." htmlFor={`${id}-font-size`}>
        <PreferenceSelect
          id={`${id}-font-size`}
          value={preferences.fontSize}
          options={EDITOR_FONT_SIZES}
          formatLabel={(size) => `${size}px`}
          onChange={(size) => updatePreference("fontSize", size)}
        />
      </PreferenceRow>
      <PreferenceRow label="Tab size" description="Spaces per indentation level." htmlFor={`${id}-tab-size`}>
        <PreferenceSelect
          id={`${id}-tab-size`}
          value={preferences.tabSize}
          options={EDITOR_TAB_SIZES}
          formatLabel={(size) => `${size} spaces`}
          onChange={(size) => updatePreference("tabSize", size)}
        />
      </PreferenceRow>
      <PreferenceRow label="Theme" description="Colour theme for code." htmlFor={`${id}-theme`}>
        <PreferenceSelect
          id={`${id}-theme`}
          value={preferences.theme}
          options={EDITOR_THEMES}
          formatLabel={(theme) => EDITOR_THEME_LABELS[theme]}
          onChange={(theme) => updatePreference("theme", theme)}
        />
      </PreferenceRow>
      <PreferenceRow
        label="Word wrap"
        description="Wrap long lines instead of scrolling sideways."
        htmlFor={`${id}-word-wrap`}
      >
        <Switch
          id={`${id}-word-wrap`}
          checked={preferences.wordWrap}
          onCheckedChange={(checked) => updatePreference("wordWrap", checked)}
        />
      </PreferenceRow>
      <PreferenceRow
        label="Minimap"
        description="Show a code overview along the editor's right edge."
        htmlFor={`${id}-minimap`}
      >
        <Switch
          id={`${id}-minimap`}
          checked={preferences.minimap}
          onCheckedChange={(checked) => updatePreference("minimap", checked)}
        />
      </PreferenceRow>
    </div>
  );
}
