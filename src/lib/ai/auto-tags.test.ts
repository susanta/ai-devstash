import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/ai/client", () => ({
  AI_MODEL: "gemini-3.5-flash-lite",
  getAiClient: () => ({ chat: { completions: { create: mocks.create } } }),
}));

import {
  AUTO_TAG_CONTENT_MAX_CHARS,
  AUTO_TAG_INSTRUCTIONS,
  buildAutoTagPrompt,
  normalizeSuggestedTags,
  parseTagSuggestions,
  requestAutoTags,
  truncateForAi,
} from "@/lib/ai/auto-tags";
import { ITEM_TAG_MAX_LENGTH } from "@/lib/validations/items";
import type { AutoTagInput } from "@/lib/validations/ai";

const INPUT: AutoTagInput = {
  typeName: "snippet",
  title: "useDebounce hook",
  description: undefined,
  content: "export function useDebounce() {}",
  language: "typescript",
  url: undefined,
  tags: ["react"],
};

function completion(content: string | null, finishReason = "stop", refusal: string | null = null) {
  return { choices: [{ finish_reason: finishReason, message: { content, refusal } }] };
}

beforeEach(() => {
  mocks.create.mockReset();
});

describe("truncateForAi", () => {
  it("leaves short text alone and cuts long text to 2000 characters", () => {
    expect(truncateForAi("short")).toBe("short");
    expect(truncateForAi("x".repeat(AUTO_TAG_CONTENT_MAX_CHARS + 50))).toHaveLength(AUTO_TAG_CONTENT_MAX_CHARS);
  });
});

describe("buildAutoTagPrompt", () => {
  it("wraps the item's fields in an <item> block and lists existing tags", () => {
    expect(buildAutoTagPrompt(INPUT)).toBe(
      [
        "<item>",
        "<type>snippet</type>",
        "<language>typescript</language>",
        "<title>useDebounce hook</title>",
        "<existing_tags>react</existing_tags>",
        "<content>",
        "export function useDebounce() {}",
        "</content>",
        "</item>",
      ].join("\n"),
    );
  });

  it("truncates content and leaves out empty fields", () => {
    const prompt = buildAutoTagPrompt({ ...INPUT, language: undefined, tags: [], content: "y".repeat(3000) });
    expect(prompt).not.toContain("<language>");
    expect(prompt).not.toContain("<existing_tags>");
    expect(prompt).toContain(`<content>\n${"y".repeat(AUTO_TAG_CONTENT_MAX_CHARS)}\n</content>`);
  });

  it("includes the URL and description for links", () => {
    const prompt = buildAutoTagPrompt({ ...INPUT, typeName: "link", content: undefined, url: "https://nextjs.org", description: "Docs" });
    expect(prompt).toContain("<url>https://nextjs.org</url>");
    expect(prompt).toContain("<description>Docs</description>");
  });
});

describe("parseTagSuggestions", () => {
  it("reads { tags: [...] } and a bare array", () => {
    expect(parseTagSuggestions('{"tags":["react","hooks"]}')).toEqual(["react", "hooks"]);
    expect(parseTagSuggestions('["react","hooks"]')).toEqual(["react", "hooks"]);
  });

  it("strips a markdown code fence", () => {
    expect(parseTagSuggestions('```json\n{"tags":["react"]}\n```')).toEqual(["react"]);
  });

  it("drops non-string entries", () => {
    expect(parseTagSuggestions('{"tags":["react",42,null,"hooks"]}')).toEqual(["react", "hooks"]);
  });

  it("returns null for invalid JSON or the wrong shape", () => {
    expect(parseTagSuggestions("react, hooks")).toBeNull();
    expect(parseTagSuggestions('{"labels":["react"]}')).toBeNull();
    expect(parseTagSuggestions("")).toBeNull();
  });
});

describe("normalizeSuggestedTags", () => {
  it("lowercases, trims, strips # and quotes, and joins words with hyphens", () => {
    expect(normalizeSuggestedTags([" React ", "#hooks", '"state management"'], [])).toEqual([
      "react",
      "hooks",
      "state-management",
    ]);
  });

  it("drops duplicates, blanks, tags the item has and over-long tags", () => {
    expect(
      normalizeSuggestedTags(["react", "React", "", "Hooks", "x".repeat(ITEM_TAG_MAX_LENGTH + 1), "typescript"], ["hooks"]),
    ).toEqual(["react", "typescript"]);
  });

  it("keeps at most five", () => {
    expect(normalizeSuggestedTags(["a", "b", "c", "d", "e", "f", "g"], [])).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("requestAutoTags", () => {
  it("asks the model with the instructions, item block, token cap, low effort and a JSON schema", async () => {
    mocks.create.mockResolvedValue(completion('{"tags":["react","debounce"]}'));

    await expect(requestAutoTags(INPUT)).resolves.toEqual(["react", "debounce"]);

    const request = mocks.create.mock.calls[0][0];
    expect(request).toMatchObject({
      model: "gemini-3.5-flash-lite",
      max_tokens: 400,
      reasoning_effort: "low",
      response_format: { type: "json_schema", json_schema: { name: "tags", strict: true } },
    });
    expect(request.messages).toEqual([
      { role: "system", content: AUTO_TAG_INSTRUCTIONS },
      { role: "user", content: buildAutoTagPrompt(INPUT) },
    ]);
    expect(request).not.toHaveProperty("store");
  });

  it("returns null when the reply was cut off, refused, empty or not JSON", async () => {
    mocks.create.mockResolvedValueOnce(completion('{"tags":["re', "length"));
    await expect(requestAutoTags(INPUT)).resolves.toBeNull();

    mocks.create.mockResolvedValueOnce(completion(null, "stop", "I can't help with that."));
    await expect(requestAutoTags(INPUT)).resolves.toBeNull();

    mocks.create.mockResolvedValueOnce({ choices: [] });
    await expect(requestAutoTags(INPUT)).resolves.toBeNull();

    mocks.create.mockResolvedValueOnce(completion("react, hooks"));
    await expect(requestAutoTags(INPUT)).resolves.toBeNull();
  });

  it("lets SDK errors through for the caller to map", async () => {
    mocks.create.mockRejectedValue(new Error("boom"));
    await expect(requestAutoTags(INPUT)).rejects.toThrow("boom");
  });
});
