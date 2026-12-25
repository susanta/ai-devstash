import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/ai/client", () => ({
  AI_MODEL: "gemini-3.5-flash-lite",
  getAiClient: () => ({ chat: { completions: { create: mocks.create } } }),
}));

import { AUTO_TAG_CONTENT_MAX_CHARS } from "@/lib/ai/auto-tags";
import {
  DESCRIPTION_INSTRUCTIONS,
  DESCRIPTION_MAX_CHARS,
  buildDescriptionPrompt,
  cleanDescription,
  parseDescription,
  requestDescription,
} from "@/lib/ai/description";
import type { DescriptionInput } from "@/lib/validations/ai";

const INPUT: DescriptionInput = {
  typeName: "snippet",
  title: "useDebounce hook",
  content: "export function useDebounce() {}",
  language: "typescript",
  url: undefined,
  fileName: undefined,
  tags: ["react"],
};

function completion(content: string | null, finishReason = "stop", refusal: string | null = null) {
  return { choices: [{ finish_reason: finishReason, message: { content, refusal } }] };
}

beforeEach(() => {
  mocks.create.mockReset();
});

describe("buildDescriptionPrompt", () => {
  it("wraps the item's fields in an <item> block and leaves out empty ones", () => {
    const prompt = buildDescriptionPrompt(INPUT);
    expect(prompt).toContain("<type>snippet</type>");
    expect(prompt).toContain("<language>typescript</language>");
    expect(prompt).toContain("<title>useDebounce hook</title>");
    expect(prompt).toContain("<tags>react</tags>");
    expect(prompt).toContain("export function useDebounce() {}");
    expect(prompt).not.toContain("<url>");
    expect(prompt).not.toContain("<file_name>");
    expect(prompt.startsWith("<item>")).toBe(true);
    expect(prompt.endsWith("</item>")).toBe(true);
  });

  it("includes the URL and file name when present", () => {
    const prompt = buildDescriptionPrompt({
      ...INPUT,
      content: undefined,
      url: "https://nextjs.org",
      fileName: "notes.pdf",
    });
    expect(prompt).toContain("<url>https://nextjs.org</url>");
    expect(prompt).toContain("<file_name>notes.pdf</file_name>");
  });

  it("truncates long content", () => {
    const prompt = buildDescriptionPrompt({ ...INPUT, content: "x".repeat(AUTO_TAG_CONTENT_MAX_CHARS + 500) });
    expect(prompt).toContain("x".repeat(AUTO_TAG_CONTENT_MAX_CHARS));
    expect(prompt).not.toContain("x".repeat(AUTO_TAG_CONTENT_MAX_CHARS + 1));
  });
});

describe("parseDescription", () => {
  it("reads the description field, also inside a code fence", () => {
    expect(parseDescription('{"description":"Debounces a value."}')).toBe("Debounces a value.");
    expect(parseDescription('```json\n{"description":"Debounces a value."}\n```')).toBe("Debounces a value.");
  });

  it("returns null for invalid JSON or the wrong shape", () => {
    expect(parseDescription("not json")).toBeNull();
    expect(parseDescription('{"summary":"x"}')).toBeNull();
    expect(parseDescription('{"description":5}')).toBeNull();
  });
});

describe("cleanDescription", () => {
  it("strips Markdown, wrapping quotes and extra whitespace", () => {
    expect(cleanDescription('  "A **React** hook that\n delays `value` updates."  ')).toBe(
      "A React hook that delays value updates.",
    );
    expect(cleanDescription("## Heading text")).toBe("Heading text");
  });

  it("cuts long text at a word boundary with an ellipsis", () => {
    const result = cleanDescription(`${"word ".repeat(100)}end`);
    expect(result.length).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
    expect(result.endsWith("word…")).toBe(true);
  });

  it("leaves short text alone", () => {
    expect(cleanDescription("Short and sweet.")).toBe("Short and sweet.");
  });
});

describe("requestDescription", () => {
  it("sends the instructions, the item block and the JSON schema", async () => {
    mocks.create.mockResolvedValue(completion('{"description":"Debounces a value in React."}'));
    await expect(requestDescription(INPUT)).resolves.toBe("Debounces a value in React.");

    const request = mocks.create.mock.calls[0][0];
    expect(request.model).toBe("gemini-3.5-flash-lite");
    expect(request.messages[0]).toEqual({ role: "system", content: DESCRIPTION_INSTRUCTIONS });
    expect(request.messages[1].content).toContain("<title>useDebounce hook</title>");
    expect(request.max_tokens).toBe(400);
    expect(request.reasoning_effort).toBe("low");
    expect(request.response_format.json_schema).toMatchObject({ name: "description", strict: true });
  });

  it("cleans the reply", async () => {
    mocks.create.mockResolvedValue(completion('{"description":"**Debounces** a value."}'));
    await expect(requestDescription(INPUT)).resolves.toBe("Debounces a value.");
  });

  it("returns null when cut off, refused, empty or unparseable", async () => {
    mocks.create.mockResolvedValueOnce(completion('{"description":"Debou', "length"));
    await expect(requestDescription(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce(completion(null, "stop", "I can't help with that."));
    await expect(requestDescription(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce(completion('{"description":"  "}'));
    await expect(requestDescription(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce(completion("nope"));
    await expect(requestDescription(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce({ choices: [] });
    await expect(requestDescription(INPUT)).resolves.toBeNull();
  });

  it("lets SDK errors through for the caller to map", async () => {
    mocks.create.mockRejectedValue(new Error("boom"));
    await expect(requestDescription(INPUT)).rejects.toThrow("boom");
  });
});
