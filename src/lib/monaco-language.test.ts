import { describe, expect, it } from "vitest";

import { getMonacoLanguage } from "@/lib/monaco-language";

describe("getMonacoLanguage", () => {
  it("returns plaintext for a missing or blank language", () => {
    expect(getMonacoLanguage(null)).toBe("plaintext");
    expect(getMonacoLanguage(undefined)).toBe("plaintext");
    expect(getMonacoLanguage("   ")).toBe("plaintext");
  });

  it("maps shell names to Monaco's shell id", () => {
    expect(getMonacoLanguage("bash")).toBe("shell");
    expect(getMonacoLanguage("zsh")).toBe("shell");
    expect(getMonacoLanguage("sh")).toBe("shell");
  });

  it("maps file extensions to language ids", () => {
    expect(getMonacoLanguage("ts")).toBe("typescript");
    expect(getMonacoLanguage("jsx")).toBe("javascript");
    expect(getMonacoLanguage("yml")).toBe("yaml");
  });

  it("trims and lowercases before mapping", () => {
    expect(getMonacoLanguage("  TypeScript ")).toBe("typescript");
    expect(getMonacoLanguage("BASH")).toBe("shell");
  });

  it("passes other languages through unchanged", () => {
    expect(getMonacoLanguage("dockerfile")).toBe("dockerfile");
    expect(getMonacoLanguage("python")).toBe("python");
  });
});
