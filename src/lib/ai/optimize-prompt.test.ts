import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/ai/client", () => ({
  AI_MODEL: "gemini-3.5-flash-lite",
  getAiClient: () => ({ chat: { completions: { create: mocks.create } } }),
}));

import {
  OPTIMIZE_MAX_CHANGES,
  OPTIMIZE_PROMPT_INSTRUCTIONS,
  buildOptimizePrompt,
  parseOptimizeReply,
  requestPromptOptimization,
  toPromptOptimization,
} from "@/lib/ai/optimize-prompt";
import type { OptimizePromptInput } from "@/lib/validations/ai";

const INPUT: OptimizePromptInput = {
  title: "Support reply",
  content: "Write a reply to {{customer_name}} about their refund.",
};

function completion(content: string | null, finishReason = "stop", refusal: string | null = null) {
  return { choices: [{ finish_reason: finishReason, message: { content, refusal } }] };
}

beforeEach(() => {
  mocks.create.mockReset();
});

describe("buildOptimizePrompt", () => {
  it("puts the title before the prompt block", () => {
    expect(buildOptimizePrompt(INPUT)).toBe(
      [
        "<title>Support reply</title>",
        "<prompt>",
        "Write a reply to {{customer_name}} about their refund.",
        "</prompt>",
      ].join("\n"),
    );
  });

  it("leaves out an empty title", () => {
    expect(buildOptimizePrompt({ ...INPUT, title: "" }).startsWith("<prompt>")).toBe(true);
  });
});

describe("parseOptimizeReply", () => {
  it("reads prompt and changes, also inside a code fence", () => {
    expect(parseOptimizeReply('{"prompt":"P","changes":["a"]}')).toEqual({ prompt: "P", changes: ["a"] });
    expect(parseOptimizeReply('```json\n{"prompt":"P","changes":[]}\n```')).toEqual({ prompt: "P", changes: [] });
  });

  it("defaults missing changes and rejects bad JSON or shape", () => {
    expect(parseOptimizeReply('{"prompt":"P"}')).toEqual({ prompt: "P", changes: [] });
    expect(parseOptimizeReply("nope")).toBeNull();
    expect(parseOptimizeReply('{"text":"P"}')).toBeNull();
  });
});

describe("toPromptOptimization", () => {
  it("trims the prompt and cleans the changes (strings only, no blanks, at most six)", () => {
    const result = toPromptOptimization("old", {
      prompt: "  You are a support agent.  ",
      changes: [" Added a role ", "", 5, "a", "b", "c", "d", "e", "f"],
    });
    expect(result.prompt).toBe("You are a support agent.");
    expect(result.unchanged).toBe(false);
    expect(result.changes).toEqual(["Added a role", "a", "b", "c", "d", "e"]);
    expect(result.changes).toHaveLength(OPTIMIZE_MAX_CHANGES);
  });

  it("is unchanged when the prompt only differs in whitespace or is empty", () => {
    expect(toPromptOptimization("Write a reply.", { prompt: "  Write  a\nreply. ", changes: ["x"] })).toEqual({
      prompt: "Write a reply.",
      changes: [],
      unchanged: true,
    });
    expect(toPromptOptimization("Write a reply.", { prompt: "  ", changes: [] }).unchanged).toBe(true);
  });
});

describe("requestPromptOptimization", () => {
  it("sends the instructions, the prompt block and the JSON schema", async () => {
    mocks.create.mockResolvedValue(
      completion('{"prompt":"You are a support agent. Reply to {{customer_name}}.","changes":["Added a role"]}'),
    );
    await expect(requestPromptOptimization(INPUT)).resolves.toEqual({
      prompt: "You are a support agent. Reply to {{customer_name}}.",
      changes: ["Added a role"],
      unchanged: false,
    });

    const request = mocks.create.mock.calls[0][0];
    expect(request.model).toBe("gemini-3.5-flash-lite");
    expect(request.messages[0]).toEqual({ role: "system", content: OPTIMIZE_PROMPT_INSTRUCTIONS });
    expect(request.messages[1].content).toContain("{{customer_name}}");
    expect(request.reasoning_effort).toBe("low");
    expect(request.response_format.json_schema).toMatchObject({ name: "optimized_prompt", strict: true });
  });

  it("reports an unchanged prompt", async () => {
    mocks.create.mockResolvedValue(completion(JSON.stringify({ prompt: INPUT.content, changes: [] })));
    await expect(requestPromptOptimization(INPUT)).resolves.toMatchObject({ unchanged: true });
  });

  it("returns null when cut off, refused, unparseable or without a choice", async () => {
    mocks.create.mockResolvedValueOnce(completion('{"prompt":"You are', "length"));
    await expect(requestPromptOptimization(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce(completion(null, "stop", "No."));
    await expect(requestPromptOptimization(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce(completion("nope"));
    await expect(requestPromptOptimization(INPUT)).resolves.toBeNull();
    mocks.create.mockResolvedValueOnce({ choices: [] });
    await expect(requestPromptOptimization(INPUT)).resolves.toBeNull();
  });

  it("lets SDK errors through for the caller to map", async () => {
    mocks.create.mockRejectedValue(new Error("boom"));
    await expect(requestPromptOptimization(INPUT)).rejects.toThrow("boom");
  });
});
