import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/ai/client", () => ({
  AI_MODEL: "gemini-3.5-flash-lite",
  getAiClient: () => ({ chat: { completions: { create: mocks.create } } }),
}));

import {
  EXPLAIN_CONTENT_MAX_CHARS,
  EXPLAIN_INSTRUCTIONS,
  buildExplainPrompt,
  cleanExplanation,
  requestExplanation,
} from "@/lib/ai/explain";
import type { ExplainCodeInput } from "@/lib/validations/ai";

const INPUT: ExplainCodeInput = {
  typeName: "command",
  title: "Undo last commit",
  language: "bash",
  content: "git reset --soft HEAD~1",
};

function completion(content: string | null, finishReason = "stop", refusal: string | null = null) {
  return { choices: [{ finish_reason: finishReason, message: { content, refusal } }] };
}

beforeEach(() => {
  mocks.create.mockReset();
});

describe("buildExplainPrompt", () => {
  it("wraps the type, language, title and content in an <item> block", () => {
    const prompt = buildExplainPrompt(INPUT);
    expect(prompt).toBe(
      [
        "<item>",
        "<type>command</type>",
        "<language>bash</language>",
        "<title>Undo last commit</title>",
        "<content>",
        "git reset --soft HEAD~1",
        "</content>",
        "</item>",
      ].join("\n"),
    );
  });

  it("leaves out an empty language and title", () => {
    const prompt = buildExplainPrompt({ ...INPUT, language: undefined, title: "" });
    expect(prompt).not.toContain("<language>");
    expect(prompt).not.toContain("<title>");
  });

  it("truncates long code and says so", () => {
    const prompt = buildExplainPrompt({ ...INPUT, content: "x".repeat(EXPLAIN_CONTENT_MAX_CHARS + 10) });
    expect(prompt).toContain("x".repeat(EXPLAIN_CONTENT_MAX_CHARS));
    expect(prompt).not.toContain("x".repeat(EXPLAIN_CONTENT_MAX_CHARS + 1));
    expect(prompt).toContain("<note>The content was cut off");
  });
});

describe("cleanExplanation", () => {
  it("trims and unwraps a reply fenced as a whole", () => {
    expect(cleanExplanation("```markdown\nResets **HEAD**.\n```")).toBe("Resets **HEAD**.");
    expect(cleanExplanation("  Resets HEAD.  ")).toBe("Resets HEAD.");
  });

  it("keeps code blocks inside the explanation", () => {
    const text = "Run it:\n\n```bash\ngit status\n```\n\nThen commit.";
    expect(cleanExplanation(text)).toBe(text);
  });
});

describe("requestExplanation", () => {
  it("sends the instructions and the item block, without a JSON schema", async () => {
    mocks.create.mockResolvedValue(completion("Moves `HEAD` back one commit."));
    await expect(requestExplanation(INPUT)).resolves.toBe("Moves `HEAD` back one commit.");

    const request = mocks.create.mock.calls[0][0];
    expect(request.model).toBe("gemini-3.5-flash-lite");
    expect(request.messages[0]).toEqual({ role: "system", content: EXPLAIN_INSTRUCTIONS });
    expect(request.messages[1].content).toContain("git reset --soft HEAD~1");
    expect(request.reasoning_effort).toBe("low");
    expect(request.max_tokens).toBeGreaterThanOrEqual(1000);
    expect(request.response_format).toBeUndefined();
  });

  it("returns null when cut off, refused, empty or without a choice", async () => {
    mocks.create.mockResolvedValueOnce(completion("Moves HEAD", "length"));
    await expect(requestExplanation(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce(completion(null, "stop", "I can't help with that."));
    await expect(requestExplanation(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce(completion("   "));
    await expect(requestExplanation(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce({ choices: [] });
    await expect(requestExplanation(INPUT)).resolves.toBeNull();
  });

  it("lets SDK errors through for the caller to map", async () => {
    mocks.create.mockRejectedValue(new Error("boom"));
    await expect(requestExplanation(INPUT)).rejects.toThrow("boom");
  });
});
