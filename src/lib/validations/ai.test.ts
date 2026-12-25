import { describe, expect, it } from "vitest";

import {
  autoTagInputSchema,
  canGenerateDescription,
  canSuggestTags,
  descriptionInputSchema,
  explainCodeInputSchema,
  hasDescribableText,
  isExplainableItemType,
  hasTaggableText,
  optimizePromptInputSchema,
  toAutoTagInput,
  toDescriptionInput,
} from "@/lib/validations/ai";
import { ITEM_CONTENT_MAX_LENGTH, ITEM_MAX_TAGS, ITEM_TITLE_MAX_LENGTH } from "@/lib/validations/items";
import type { ItemFormValues } from "@/types/item";

const VALUES: ItemFormValues = {
  title: "useDebounce hook",
  description: "Delays a value",
  content: "export function useDebounce() {}",
  language: "typescript",
  url: "https://example.com",
  tags: "react, hooks",
};

describe("autoTagInputSchema", () => {
  it("trims fields and turns blanks into undefined", () => {
    const parsed = autoTagInputSchema.parse({
      typeName: " snippet ",
      title: "  Title  ",
      description: "   ",
      content: null,
      tags: [" react "],
    });
    expect(parsed).toEqual({
      typeName: "snippet",
      title: "Title",
      description: undefined,
      content: undefined,
      language: undefined,
      url: undefined,
      tags: ["react"],
    });
  });

  it("defaults the title and tags", () => {
    expect(autoTagInputSchema.parse({ typeName: "note" })).toMatchObject({ title: "", tags: [] });
  });

  it("rejects a missing type, a long title and too many tags", () => {
    expect(autoTagInputSchema.safeParse({ title: "x" }).success).toBe(false);
    expect(autoTagInputSchema.safeParse({ typeName: "note", title: "x".repeat(ITEM_TITLE_MAX_LENGTH + 1) }).success).toBe(false);
    const tags = Array.from({ length: ITEM_MAX_TAGS + 1 }, (_, index) => `tag-${index}`);
    expect(autoTagInputSchema.safeParse({ typeName: "note", tags }).success).toBe(false);
  });
});

describe("hasTaggableText", () => {
  it("needs a title, description, content or URL", () => {
    const base = autoTagInputSchema.parse({ typeName: "note" });
    expect(hasTaggableText(base)).toBe(false);
    expect(hasTaggableText({ ...base, title: "x" })).toBe(true);
    expect(hasTaggableText({ ...base, content: "x" })).toBe(true);
    expect(hasTaggableText({ ...base, url: "https://x.dev" })).toBe(true);
    expect(hasTaggableText({ ...base, tags: ["react"] })).toBe(false);
  });
});

describe("toAutoTagInput", () => {
  it("keeps content and language for code types, not the URL", () => {
    expect(toAutoTagInput("snippet", VALUES)).toEqual({
      typeName: "snippet",
      title: "useDebounce hook",
      description: "Delays a value",
      content: "export function useDebounce() {}",
      language: "typescript",
      url: null,
      tags: ["react", "hooks"],
    });
  });

  it("keeps the URL for links, not content or language", () => {
    expect(toAutoTagInput("link", VALUES)).toMatchObject({ content: null, language: null, url: "https://example.com" });
  });
});

describe("canSuggestTags", () => {
  it("is true with a title and false for an empty form", () => {
    expect(canSuggestTags("note", VALUES)).toBe(true);
    expect(canSuggestTags("note", { ...VALUES, title: " ", description: "", content: "" })).toBe(false);
  });

  it("ignores fields the type doesn't have", () => {
    expect(canSuggestTags("note", { ...VALUES, title: "", description: "", content: "", url: "https://x.dev" })).toBe(false);
  });
});

describe("toDescriptionInput", () => {
  it("leaves out the current description and fields the type doesn't have", () => {
    expect(toDescriptionInput("snippet", VALUES, "ignored.pdf")).toEqual({
      typeName: "snippet",
      title: "useDebounce hook",
      content: "export function useDebounce() {}",
      language: "typescript",
      url: null,
      fileName: null,
      tags: ["react", "hooks"],
    });
  });

  it("keeps the URL for links and the file name for files and images", () => {
    expect(toDescriptionInput("link", VALUES)).toMatchObject({ url: "https://example.com", content: null });
    expect(toDescriptionInput("file", VALUES, "notes.pdf")).toMatchObject({ fileName: "notes.pdf", content: null });
    expect(toDescriptionInput("image", VALUES, "diagram.png")).toMatchObject({ fileName: "diagram.png" });
  });
});

describe("descriptionInputSchema", () => {
  it("drops a description and turns a blank file name into undefined", () => {
    const parsed = descriptionInputSchema.parse({ typeName: "file", description: "old", fileName: "  ", tags: [] });
    expect(parsed).not.toHaveProperty("description");
    expect(parsed.fileName).toBeUndefined();
  });

  it("rejects an overlong file name", () => {
    expect(descriptionInputSchema.safeParse({ typeName: "file", fileName: "a".repeat(256) }).success).toBe(false);
  });
});

describe("hasDescribableText / canGenerateDescription", () => {
  const EMPTY: ItemFormValues = { title: "", description: "Old text", content: "", language: "", url: "", tags: "react" };

  it("needs a title, content, URL or file name; a description or tags alone aren't enough", () => {
    expect(hasDescribableText(descriptionInputSchema.parse({ typeName: "note", tags: ["react"] }))).toBe(false);
    expect(canGenerateDescription("note", EMPTY)).toBe(false);
    expect(canGenerateDescription("note", { ...EMPTY, content: "Some text" })).toBe(true);
    expect(canGenerateDescription("link", { ...EMPTY, url: "https://example.com" })).toBe(true);
    expect(canGenerateDescription("file", EMPTY, "notes.pdf")).toBe(true);
    expect(canGenerateDescription("file", EMPTY, null)).toBe(false);
  });

  it("ignores fields the type doesn't have", () => {
    expect(canGenerateDescription("snippet", { ...EMPTY, url: "https://example.com" })).toBe(false);
  });
});

describe("optimizePromptInputSchema", () => {
  it("trims the title, keeps the prompt as written and rejects blank prompts", () => {
    expect(optimizePromptInputSchema.parse({ title: "  Reply  ", content: "  Hi {{name}}\n" })).toEqual({
      title: "Reply",
      content: "  Hi {{name}}\n",
    });
    expect(optimizePromptInputSchema.parse({ content: "Hi" }).title).toBe("");
    expect(optimizePromptInputSchema.safeParse({ title: "x", content: " \n " }).success).toBe(false);
  });
});

describe("isExplainableItemType", () => {
  it("is true only for snippets and commands", () => {
    expect(isExplainableItemType("snippet")).toBe(true);
    expect(isExplainableItemType("command")).toBe(true);
    for (const type of ["prompt", "note", "link", "file", "image", "custom"]) {
      expect(isExplainableItemType(type)).toBe(false);
    }
  });
});

describe("explainCodeInputSchema", () => {
  it("accepts a snippet or command with content, trimming the title and blank language", () => {
    expect(
      explainCodeInputSchema.parse({ typeName: "snippet", title: "  Hook  ", language: " ", content: "const a = 1;" }),
    ).toEqual({ typeName: "snippet", title: "Hook", language: undefined, content: "const a = 1;" });
  });

  it("rejects other types, blank content and oversized content", () => {
    expect(explainCodeInputSchema.safeParse({ typeName: "note", content: "text" }).success).toBe(false);
    expect(explainCodeInputSchema.safeParse({ typeName: "command", content: "   " }).success).toBe(false);
    expect(
      explainCodeInputSchema.safeParse({ typeName: "command", content: "x".repeat(ITEM_CONTENT_MAX_LENGTH + 1) })
        .success,
    ).toBe(false);
  });
});