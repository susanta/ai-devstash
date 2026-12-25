"use client";

import type { OnMount } from "@monaco-editor/react";
import { useState } from "react";

import { clampEditorHeight, estimateEditorHeight } from "@/lib/monaco-options";

/**
 * Editor height that fits its content between `minHeight` and the maximum: estimated from the
 * line count before mount, then following Monaco's content height. Pass `handleMount` as `onMount`.
 */
export function useEditorAutoHeight(value: string, minHeight: number, lineHeight: number) {
  const [height, setHeight] = useState(() => estimateEditorHeight(value, minHeight, lineHeight));

  const handleMount: OnMount = (editor) => {
    const resize = () => setHeight(clampEditorHeight(editor.getContentHeight(), minHeight));
    editor.onDidContentSizeChange(resize);
    resize();
  };

  return { height, handleMount };
}
