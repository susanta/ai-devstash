import { describe, expect, it } from "vitest";

import { CODE_LANGUAGES, getCodeLanguageOptions, toLanguageSelectValue } from "@/lib/constants/code-languages";
import { getMonacoLanguage } from "@/lib/monaco-language";

describe("CODE_LANGUAGES", () => {
  it("starts with Plain text as the null option", () => {
    expect(CODE_LANGUAGES[0]).toEqual({ value: null, label: "Plain text" });
  });

  it("has unique values and labels", () => {
    const values = CODE_LANGUAGES.map((option) => option.value);
    const labels = CODE_LANGUAGES.map((option) => option.label);
    expect(new Set(values).size).toBe(values.length);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("stores lowercase values that map to a Monaco id", () => {
    for (const { value } of CODE_LANGUAGES.slice(1)) {
      expect(value).toBe(value?.toLowerCase());
      expect(getMonacoLanguage(value)).not.toBe("plaintext");
    }
    expect(getMonacoLanguage("bash")).toBe("shell");
  });
});

describe("toLanguageSelectValue", () => {
  it("treats blank as Plain text", () => {
    expect(toLanguageSelectValue("")).toBeNull();
    expect(toLanguageSelectValue("   ")).toBeNull();
  });

  it("matches listed languages case-insensitively", () => {
    expect(toLanguageSelectValue("typescript")).toBe("typescript");
    expect(toLanguageSelectValue(" TypeScript ")).toBe("typescript");
  });

  it("keeps unlisted languages as typed (trimmed)", () => {
    expect(toLanguageSelectValue(" ts ")).toBe("ts");
    expect(toLanguageSelectValue("Elixir")).toBe("Elixir");
  });
});

describe("getCodeLanguageOptions", () => {
  it("returns the list unchanged for blank or listed languages", () => {
    expect(getCodeLanguageOptions("")).toBe(CODE_LANGUAGES);
    expect(getCodeLanguageOptions("Python")).toBe(CODE_LANGUAGES);
  });

  it("adds an unlisted language right after Plain text", () => {
    const options = getCodeLanguageOptions("elixir");
    expect(options).toHaveLength(CODE_LANGUAGES.length + 1);
    expect(options[0]).toEqual(CODE_LANGUAGES[0]);
    expect(options[1]).toEqual({ value: "elixir", label: "elixir" });
    expect(options.slice(2)).toEqual(CODE_LANGUAGES.slice(1));
  });
});
