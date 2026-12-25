import { describe, expect, it } from "vitest";

import {
  addTagToInput,
  createItemSchema,
  formDataToUpdateItemInput,
  ITEM_MAX_COLLECTIONS,
  ITEM_MAX_TAGS,
  ITEM_TAG_MAX_LENGTH,
  ITEM_TITLE_MAX_LENGTH,
  parseTagsInput,
  updateItemSchema,
  type CreateItemInput,
  type UpdateItemInput,
} from "@/lib/validations/items";

const VALID_INPUT: UpdateItemInput = {
  title: "useDebounce hook",
  description: "Debounce a value",
  content: "const x = 1;",
  language: "typescript",
  url: null,
  tags: ["react", "hooks"],
  collectionIds: ["col-1"],
};

function parse(overrides: Partial<UpdateItemInput>) {
  return updateItemSchema.safeParse({ ...VALID_INPUT, ...overrides });
}

function fieldErrors(overrides: Partial<UpdateItemInput>) {
  const result = parse(overrides);
  if (result.success) throw new Error("Expected validation to fail");
  return result.error.issues.map((issue) => issue.path[0]);
}

describe("updateItemSchema", () => {
  it("accepts a valid payload", () => {
    expect(parse({}).data).toEqual(VALID_INPUT);
  });

  it("trims the title and rejects a blank one", () => {
    expect(parse({ title: "  Title  " }).data?.title).toBe("Title");
    expect(fieldErrors({ title: "   " })).toEqual(["title"]);
  });

  it("rejects a title over the length limit", () => {
    expect(fieldErrors({ title: "a".repeat(ITEM_TITLE_MAX_LENGTH + 1) })).toEqual(["title"]);
  });

  it("turns blank or missing optional fields into null", () => {
    const result = parse({ description: "   ", content: " \n ", language: "", url: undefined });
    expect(result.data).toMatchObject({ description: null, content: null, language: null, url: null });
  });

  it("keeps content whitespace so code indentation survives", () => {
    expect(parse({ content: "  indented\n" }).data?.content).toBe("  indented\n");
  });

  it("accepts http(s) URLs and trims them", () => {
    expect(parse({ url: " https://example.com/a " }).data?.url).toBe("https://example.com/a");
  });

  it.each(["javascript:alert(1)", "example.com", "ftp://example.com"])("rejects the URL %j", (url) => {
    expect(fieldErrors({ url })).toEqual(["url"]);
  });

  it("trims tags and removes repeats, keeping letter case", () => {
    expect(parse({ tags: [" react ", "react", "React"] }).data?.tags).toEqual(["react", "React"]);
  });

  it("rejects empty, too long or too many tags", () => {
    expect(fieldErrors({ tags: ["  "] })).toEqual(["tags"]);
    expect(fieldErrors({ tags: ["a".repeat(ITEM_TAG_MAX_LENGTH + 1)] })).toEqual(["tags"]);
    expect(fieldErrors({ tags: Array.from({ length: ITEM_MAX_TAGS + 1 }, (_, i) => `t${i}`) })).toEqual([
      "tags",
    ]);
  });

  it("defaults collections to none and removes repeated ids", () => {
    expect(parse({ collectionIds: undefined }).data?.collectionIds).toEqual([]);
    expect(parse({ collectionIds: ["col-1", "col-2", "col-1"] }).data?.collectionIds).toEqual(["col-1", "col-2"]);
  });

  it("rejects empty, too long or too many collection ids", () => {
    expect(fieldErrors({ collectionIds: [""] })).toEqual(["collectionIds"]);
    expect(fieldErrors({ collectionIds: ["a".repeat(101)] })).toEqual(["collectionIds"]);
    expect(
      fieldErrors({ collectionIds: Array.from({ length: ITEM_MAX_COLLECTIONS + 1 }, (_, i) => `col-${i}`) }),
    ).toEqual(["collectionIds"]);
  });
});

describe("createItemSchema", () => {
  const CREATE_INPUT: CreateItemInput = { typeName: "snippet", ...VALID_INPUT };

  function createErrors(overrides: Partial<CreateItemInput>) {
    const result = createItemSchema.safeParse({ ...CREATE_INPUT, ...overrides });
    if (result.success) throw new Error("Expected validation to fail");
    return result.error.issues.map((issue) => [issue.path[0], issue.message]);
  }

  it.each(["snippet", "prompt", "command", "note"] as const)("accepts a %s without a URL", (typeName) => {
    expect(createItemSchema.safeParse({ ...CREATE_INPUT, typeName }).success).toBe(true);
  });

  it("accepts a link with an http(s) URL", () => {
    const result = createItemSchema.safeParse({ ...CREATE_INPUT, typeName: "link", url: " https://example.com " });
    expect(result.data?.url).toBe("https://example.com");
  });

  it.each(["custom", "recipe"])("rejects the %s type", (typeName) => {
    expect(createErrors({ typeName } as unknown as Partial<CreateItemInput>)).toEqual([
      ["typeName", "Choose an item type"],
    ]);
  });

  it.each(["file", "image"] as const)("requires an uploaded file for the %s type", (typeName) => {
    expect(createErrors({ typeName })).toEqual([["file", "Upload a file first"]]);
  });

  it("accepts a file item with its upload", () => {
    const result = createItemSchema.safeParse({
      ...CREATE_INPUT,
      typeName: "file",
      file: { key: "uploads/user-1/abc.pdf", fileName: "guide.pdf", fileSize: 2048 },
    });
    expect(result.success).toBe(true);
  });

  it("rejects an upload over the largest allowed size", () => {
    const errors = createErrors({
      typeName: "file",
      file: { key: "uploads/user-1/abc.pdf", fileName: "guide.pdf", fileSize: 10 * 1024 * 1024 + 1 },
    });
    expect(errors.map(([path]) => path)).toEqual(["file"]);
  });

  it("requires a URL for links, treating a blank one as missing", () => {
    expect(createErrors({ typeName: "link", url: "   " })).toEqual([["url", "URL is required"]]);
  });

  it("reports the missing URL together with other field errors", () => {
    // The New item dialog shows every error at once, so the URL rule must run even when the title fails.
    expect(createErrors({ typeName: "link", title: " ", url: null })).toEqual([
      ["title", "Title is required"],
      ["url", "URL is required"],
    ]);
  });
});

describe("formDataToUpdateItemInput", () => {
  it("reads every field and parses the tags text", () => {
    const formData = new FormData();
    formData.set("title", "Title");
    formData.set("description", "Description");
    formData.set("content", "code");
    formData.set("language", "ts");
    formData.set("url", "https://example.com");
    formData.set("tags", "react, hooks, react");
    formData.append("collectionIds", "col-1");
    formData.append("collectionIds", "col-2");

    expect(formDataToUpdateItemInput(formData)).toEqual({
      title: "Title",
      description: "Description",
      content: "code",
      language: "ts",
      url: "https://example.com",
      tags: ["react", "hooks"],
      collectionIds: ["col-1", "col-2"],
    });
  });

  it("ignores file values posted as collection ids", () => {
    const formData = new FormData();
    formData.append("collectionIds", "col-1");
    formData.append("collectionIds", new Blob(["x"]));

    expect(formDataToUpdateItemInput(formData).collectionIds).toEqual(["col-1"]);
  });

  it("returns null for fields the form didn't render and an empty title when missing", () => {
    expect(formDataToUpdateItemInput(new FormData())).toEqual({
      title: "",
      description: null,
      content: null,
      language: null,
      url: null,
      tags: [],
      collectionIds: [],
    });
  });

  it("ignores file values posted in place of text", () => {
    const formData = new FormData();
    formData.set("title", new Blob(["x"]));

    expect(formDataToUpdateItemInput(formData).title).toBe("");
  });
});

describe("parseTagsInput", () => {
  it("splits on commas, trims and drops blanks", () => {
    expect(parseTagsInput(" react, hooks ,, performance ,")).toEqual(["react", "hooks", "performance"]);
  });

  it("removes repeated tags", () => {
    expect(parseTagsInput("react, react, hooks")).toEqual(["react", "hooks"]);
  });

  it("returns an empty list for blank input", () => {
    expect(parseTagsInput("  ")).toEqual([]);
  });
});

describe("addTagToInput", () => {
  it("appends a tag to the comma-separated field", () => {
    expect(addTagToInput("react, hooks", "typescript")).toBe("react, hooks, typescript");
  });

  it("starts the list when the field is empty", () => {
    expect(addTagToInput("", "react")).toBe("react");
  });

  it("leaves the field unchanged when the tag is already there, ignoring case", () => {
    expect(addTagToInput("React,  hooks", "react")).toBe("React,  hooks");
  });

  it("ignores a blank tag", () => {
    expect(addTagToInput("react", "  ")).toBe("react");
  });
});
