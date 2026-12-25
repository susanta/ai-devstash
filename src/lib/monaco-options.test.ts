import { describe, expect, it } from "vitest";

import { DEFAULT_EDITOR_PREFERENCES } from "@/lib/editor-preferences";
import {
  EDITOR_MAX_HEIGHT,
  clampEditorHeight,
  estimateEditorHeight,
  getMonacoOptions,
} from "@/lib/monaco-options";

describe("getMonacoOptions", () => {
  it("applies the editor preferences", () => {
    const options = getMonacoOptions(
      { fontSize: 16, tabSize: 4, theme: "monokai", wordWrap: false, minimap: true },
      { isDisplay: false, readOnly: false, ariaLabel: "Code" },
    );
    expect(options).toMatchObject({
      fontSize: 16,
      lineHeight: 26,
      tabSize: 4,
      detectIndentation: false,
      wordWrap: "off",
      minimap: { enabled: true },
      ariaLabel: "Code",
    });
  });

  it("hides editing chrome and is read-only in display mode", () => {
    const options = getMonacoOptions(DEFAULT_EDITOR_PREFERENCES, {
      isDisplay: true,
      readOnly: false,
      ariaLabel: "Snippet content",
    });
    expect(options).toMatchObject({
      readOnly: true,
      domReadOnly: true,
      lineNumbers: "off",
      folding: false,
      renderLineHighlight: "none",
      contextmenu: false,
      wordWrap: "on",
    });
  });

  it("shows editing chrome and follows readOnly when editable", () => {
    const options = getMonacoOptions(DEFAULT_EDITOR_PREFERENCES, {
      isDisplay: false,
      readOnly: true,
      ariaLabel: "Code",
    });
    expect(options).toMatchObject({ readOnly: true, lineNumbers: "on", folding: true, contextmenu: true });
  });
});

describe("estimateEditorHeight", () => {
  it("counts lines plus padding", () => {
    expect(estimateEditorHeight("a\nb\nc", 0, 20)).toBe(3 * 20 + 24);
  });

  it("keeps the minimum height", () => {
    expect(estimateEditorHeight("a", 160, 20)).toBe(160);
  });

  it("caps at the maximum height", () => {
    expect(estimateEditorHeight("x\n".repeat(100), 0, 20)).toBe(EDITOR_MAX_HEIGHT);
  });
});

describe("clampEditorHeight", () => {
  it("clamps between the minimum and maximum", () => {
    expect(clampEditorHeight(50, 160)).toBe(160);
    expect(clampEditorHeight(250, 160)).toBe(250);
    expect(clampEditorHeight(900, 0)).toBe(EDITOR_MAX_HEIGHT);
  });
});
