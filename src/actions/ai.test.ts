import OpenAI from "openai";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUserId: vi.fn(),
  hasProAccess: vi.fn(),
  checkRateLimit: vi.fn(),
  requestAutoTags: vi.fn(),
  requestDescription: vi.fn(),
  requestExplanation: vi.fn(),
  requestPromptOptimization: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ getSessionUserId: mocks.getSessionUserId }));
vi.mock("@/lib/billing/usage-limits", () => ({
  hasProAccess: mocks.hasProAccess,
  PRO_FEATURE_ERROR: "This is a Pro feature. Upgrade to Pro to use it.",
}));
vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: mocks.checkRateLimit,
  getRateLimitMessage: () => "Too many attempts. Please try again in 5 minutes.",
}));
vi.mock("@/lib/ai/auto-tags", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/auto-tags")>()),
  requestAutoTags: mocks.requestAutoTags,
}));
vi.mock("@/lib/ai/description", () => ({ requestDescription: mocks.requestDescription }));
vi.mock("@/lib/ai/explain", () => ({ requestExplanation: mocks.requestExplanation }));
vi.mock("@/lib/ai/optimize-prompt", () => ({ requestPromptOptimization: mocks.requestPromptOptimization }));

import { explainCode, generateAutoTags, generateDescription, getAiAccess, optimizePrompt } from "@/actions/ai";
import { AI_BUSY_ERROR, AI_UNAVAILABLE_ERROR } from "@/lib/ai/errors";
import type { AutoTagInputValues, DescriptionInputValues } from "@/lib/validations/ai";

const INPUT: AutoTagInputValues = {
  typeName: "snippet",
  title: "useDebounce hook",
  content: "export function useDebounce() {}",
  language: "typescript",
  tags: ["react"],
};

beforeEach(() => {
  mocks.getSessionUserId.mockResolvedValue("user-1");
  mocks.hasProAccess.mockResolvedValue(true);
  mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 19, reset: 0 });
  mocks.requestAutoTags.mockResolvedValue(["React", "debounce", "hooks"]);
  mocks.requestDescription.mockResolvedValue("Debounces a changing value in React.");
  mocks.requestExplanation.mockResolvedValue("Moves `HEAD` back one commit.");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("generateAutoTags", () => {
  it("refuses when not signed in, without calling the model", async () => {
    mocks.getSessionUserId.mockResolvedValue(null);
    await expect(generateAutoTags(INPUT)).resolves.toEqual({
      success: false,
      error: "You need to be signed in to do that.",
      code: "not_signed_in",
    });
    expect(mocks.requestAutoTags).not.toHaveBeenCalled();
  });

  it("refuses users without Pro access, before the rate limit and the model", async () => {
    mocks.hasProAccess.mockResolvedValue(false);
    await expect(generateAutoTags(INPUT)).resolves.toMatchObject({ success: false, code: "pro_required" });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.requestAutoTags).not.toHaveBeenCalled();
  });

  it("fails closed when the plan can't be read", async () => {
    mocks.hasProAccess.mockRejectedValue(new Error("db down"));
    await expect(generateAutoTags(INPUT)).resolves.toMatchObject({ success: false, code: "unavailable" });
    expect(mocks.requestAutoTags).not.toHaveBeenCalled();
  });

  it("applies the ai rate limit per user", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 300_000 });
    await expect(generateAutoTags(INPUT)).resolves.toEqual({
      success: false,
      error: "Too many attempts. Please try again in 5 minutes.",
      code: "rate_limited",
    });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("ai", "user-1");
    expect(mocks.requestAutoTags).not.toHaveBeenCalled();
  });

  it("rejects invalid input", async () => {
    await expect(generateAutoTags({ ...INPUT, typeName: "" })).resolves.toMatchObject({
      success: false,
      code: "invalid_input",
    });
    expect(mocks.requestAutoTags).not.toHaveBeenCalled();
  });

  it("asks for a title or content when there's nothing to tag", async () => {
    await expect(generateAutoTags({ typeName: "note", title: "  ", content: "", tags: ["react"] })).resolves.toEqual({
      success: false,
      error: "Add a title or some content first.",
      code: "invalid_input",
    });
    expect(mocks.requestAutoTags).not.toHaveBeenCalled();
  });

  it("returns normalized suggestions without the item's existing tags", async () => {
    await expect(generateAutoTags(INPUT)).resolves.toEqual({ success: true, data: { tags: ["debounce", "hooks"] } });
    expect(mocks.requestAutoTags).toHaveBeenCalledWith(
      expect.objectContaining({ typeName: "snippet", title: "useDebounce hook", tags: ["react"] }),
    );
  });

  it("returns no suggestions when the model gives nothing usable", async () => {
    mocks.requestAutoTags.mockResolvedValue(null);
    await expect(generateAutoTags(INPUT)).resolves.toEqual({ success: true, data: { tags: [] } });
  });

  it("maps AI errors to a friendly message and logs without item content", async () => {
    mocks.requestAutoTags.mockRejectedValue(new OpenAI.InternalServerError(503, undefined, "high demand", new Headers()));
    await expect(generateAutoTags(INPUT)).resolves.toEqual({ success: false, error: AI_BUSY_ERROR, code: "unavailable" });

    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain("user-1");
    expect(logged).not.toContain("useDebounce");
  });

  it("says AI is unavailable when the key is missing", async () => {
    mocks.requestAutoTags.mockRejectedValue(new Error("GEMINI_API_KEY is not set"));
    await expect(generateAutoTags(INPUT)).resolves.toEqual({
      success: false,
      error: AI_UNAVAILABLE_ERROR,
      code: "unavailable",
    });
  });
});

describe("generateDescription", () => {
  const DESCRIPTION_INPUT: DescriptionInputValues = { ...INPUT, fileName: null };

  it("refuses when not signed in, without calling the model", async () => {
    mocks.getSessionUserId.mockResolvedValue(null);
    await expect(generateDescription(DESCRIPTION_INPUT)).resolves.toMatchObject({
      success: false,
      code: "not_signed_in",
    });
    expect(mocks.requestDescription).not.toHaveBeenCalled();
  });

  it("refuses users without Pro access, before the rate limit", async () => {
    mocks.hasProAccess.mockResolvedValue(false);
    await expect(generateDescription(DESCRIPTION_INPUT)).resolves.toMatchObject({
      success: false,
      code: "pro_required",
    });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.requestDescription).not.toHaveBeenCalled();
  });

  it("shares the ai rate limit", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 300_000 });
    await expect(generateDescription(DESCRIPTION_INPUT)).resolves.toMatchObject({
      success: false,
      code: "rate_limited",
    });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("ai", "user-1");
    expect(mocks.requestDescription).not.toHaveBeenCalled();
  });

  it("rejects invalid input", async () => {
    await expect(generateDescription({ ...DESCRIPTION_INPUT, typeName: "" })).resolves.toMatchObject({
      success: false,
      code: "invalid_input",
    });
    expect(mocks.requestDescription).not.toHaveBeenCalled();
  });

  it("asks for a title or content when there's nothing to describe", async () => {
    await expect(generateDescription({ typeName: "note", title: " ", tags: ["react"] })).resolves.toEqual({
      success: false,
      error: "Add a title or some content first.",
      code: "invalid_input",
    });
    expect(mocks.requestDescription).not.toHaveBeenCalled();
  });

  it("describes a file item from its file name alone", async () => {
    await expect(
      generateDescription({ typeName: "file", title: "", fileName: "nginx.conf.md", tags: [] }),
    ).resolves.toMatchObject({ success: true });
    expect(mocks.requestDescription).toHaveBeenCalledWith(expect.objectContaining({ fileName: "nginx.conf.md" }));
  });

  it("returns the generated description", async () => {
    await expect(generateDescription(DESCRIPTION_INPUT)).resolves.toEqual({
      success: true,
      data: { description: "Debounces a changing value in React." },
    });
  });

  it("fails with a hint when the model gives nothing usable", async () => {
    mocks.requestDescription.mockResolvedValue(null);
    await expect(generateDescription(DESCRIPTION_INPUT)).resolves.toEqual({
      success: false,
      error: "Couldn't write a description for this item. Try adding more detail.",
      code: "unavailable",
    });
  });

  it("maps AI errors to a friendly message and logs without item content", async () => {
    mocks.requestDescription.mockRejectedValue(
      new OpenAI.RateLimitError(429, undefined, "quota", new Headers()),
    );
    await expect(generateDescription(DESCRIPTION_INPUT)).resolves.toEqual({
      success: false,
      error: AI_BUSY_ERROR,
      code: "unavailable",
    });
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain("user-1");
    expect(logged).not.toContain("useDebounce");
  });
});

describe("explainCode", () => {
  const EXPLAIN_INPUT = {
    typeName: "command",
    title: "Undo last commit",
    language: "bash",
    content: "git reset --soft HEAD~1",
  } as const;

  it("refuses when not signed in, without calling the model", async () => {
    mocks.getSessionUserId.mockResolvedValue(null);
    await expect(explainCode(EXPLAIN_INPUT)).resolves.toMatchObject({ success: false, code: "not_signed_in" });
    expect(mocks.requestExplanation).not.toHaveBeenCalled();
  });

  it("refuses users without Pro access, before the rate limit", async () => {
    mocks.hasProAccess.mockResolvedValue(false);
    await expect(explainCode(EXPLAIN_INPUT)).resolves.toEqual({
      success: false,
      error: "This is a Pro feature. Upgrade to Pro to use it.",
      code: "pro_required",
    });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.requestExplanation).not.toHaveBeenCalled();
  });

  it("fails closed when the plan can't be read", async () => {
    mocks.hasProAccess.mockRejectedValue(new Error("db down"));
    await expect(explainCode(EXPLAIN_INPUT)).resolves.toMatchObject({ success: false, code: "unavailable" });
    expect(mocks.requestExplanation).not.toHaveBeenCalled();
  });

  it("shares the ai rate limit", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 300_000 });
    await expect(explainCode(EXPLAIN_INPUT)).resolves.toMatchObject({ success: false, code: "rate_limited" });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("ai", "user-1");
    expect(mocks.requestExplanation).not.toHaveBeenCalled();
  });

  it("rejects types other than snippets and commands, and empty content", async () => {
    await expect(explainCode({ ...EXPLAIN_INPUT, typeName: "note" as "command" })).resolves.toEqual({
      success: false,
      error: "Only snippets and commands with content can be explained.",
      code: "invalid_input",
    });
    await expect(explainCode({ ...EXPLAIN_INPUT, content: "  " })).resolves.toMatchObject({ code: "invalid_input" });
    expect(mocks.requestExplanation).not.toHaveBeenCalled();
  });

  it("returns the explanation", async () => {
    await expect(explainCode(EXPLAIN_INPUT)).resolves.toEqual({
      success: true,
      data: { explanation: "Moves `HEAD` back one commit." },
    });
    expect(mocks.requestExplanation).toHaveBeenCalledWith(EXPLAIN_INPUT);
  });

  it("fails with a retry hint when the model gives nothing usable", async () => {
    mocks.requestExplanation.mockResolvedValue(null);
    await expect(explainCode(EXPLAIN_INPUT)).resolves.toEqual({
      success: false,
      error: "Couldn't explain this code. Please try again.",
      code: "unavailable",
    });
  });

  it("maps AI errors to a friendly message and logs without the code", async () => {
    mocks.requestExplanation.mockRejectedValue(
      new OpenAI.InternalServerError(503, undefined, "high demand", new Headers()),
    );
    await expect(explainCode(EXPLAIN_INPUT)).resolves.toEqual({
      success: false,
      error: AI_BUSY_ERROR,
      code: "unavailable",
    });
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain("user-1");
    expect(logged).not.toContain("git reset");
  });
});

describe("optimizePrompt", () => {
  const PROMPT_INPUT = { title: "Support reply", content: "Write a reply to {{customer_name}}." };
  const OPTIMIZATION = { prompt: "You are a support agent.", changes: ["Added a role"], unchanged: false };

  beforeEach(() => {
    mocks.requestPromptOptimization.mockResolvedValue(OPTIMIZATION);
  });

  it("refuses when not signed in, without calling the model", async () => {
    mocks.getSessionUserId.mockResolvedValue(null);
    await expect(optimizePrompt(PROMPT_INPUT)).resolves.toMatchObject({ success: false, code: "not_signed_in" });
    expect(mocks.requestPromptOptimization).not.toHaveBeenCalled();
  });

  it("refuses users without Pro access, before the rate limit", async () => {
    mocks.hasProAccess.mockResolvedValue(false);
    await expect(optimizePrompt(PROMPT_INPUT)).resolves.toMatchObject({ success: false, code: "pro_required" });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.requestPromptOptimization).not.toHaveBeenCalled();
  });

  it("fails closed when the plan can't be read", async () => {
    mocks.hasProAccess.mockRejectedValue(new Error("db down"));
    await expect(optimizePrompt(PROMPT_INPUT)).resolves.toMatchObject({ success: false, code: "unavailable" });
  });

  it("shares the ai rate limit", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 300_000 });
    await expect(optimizePrompt(PROMPT_INPUT)).resolves.toMatchObject({ success: false, code: "rate_limited" });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("ai", "user-1");
    expect(mocks.requestPromptOptimization).not.toHaveBeenCalled();
  });

  it("asks for prompt text when the content is blank", async () => {
    await expect(optimizePrompt({ title: "x", content: "  " })).resolves.toEqual({
      success: false,
      error: "Add some prompt text first.",
      code: "invalid_input",
    });
    expect(mocks.requestPromptOptimization).not.toHaveBeenCalled();
  });

  it("refuses prompts over 8,000 characters instead of shortening them", async () => {
    await expect(optimizePrompt({ title: "", content: "x".repeat(8_001) })).resolves.toEqual({
      success: false,
      error: "This prompt is too long to optimize (8,000 characters max).",
      code: "invalid_input",
    });
    expect(mocks.requestPromptOptimization).not.toHaveBeenCalled();
  });

  it("returns the optimization", async () => {
    await expect(optimizePrompt(PROMPT_INPUT)).resolves.toEqual({ success: true, data: OPTIMIZATION });
    expect(mocks.requestPromptOptimization).toHaveBeenCalledWith(PROMPT_INPUT);
  });

  it("fails with a retry hint when the model gives nothing usable", async () => {
    mocks.requestPromptOptimization.mockResolvedValue(null);
    await expect(optimizePrompt(PROMPT_INPUT)).resolves.toEqual({
      success: false,
      error: "Couldn't optimize this prompt. Please try again.",
      code: "unavailable",
    });
  });

  it("maps AI errors to a friendly message and logs without the prompt", async () => {
    mocks.requestPromptOptimization.mockRejectedValue(new Error("GEMINI_API_KEY is not set"));
    await expect(optimizePrompt(PROMPT_INPUT)).resolves.toEqual({
      success: false,
      error: AI_UNAVAILABLE_ERROR,
      code: "unavailable",
    });
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain("user-1");
    expect(logged).not.toContain("customer_name");
  });
});

describe("getAiAccess", () => {
  it("is unavailable when signed out", async () => {
    mocks.getSessionUserId.mockResolvedValue(null);
    await expect(getAiAccess()).resolves.toEqual({ success: true, data: { available: false } });
    expect(mocks.hasProAccess).not.toHaveBeenCalled();
  });

  it("follows hasProAccess", async () => {
    await expect(getAiAccess()).resolves.toEqual({ success: true, data: { available: true } });
    mocks.hasProAccess.mockResolvedValue(false);
    await expect(getAiAccess()).resolves.toEqual({ success: true, data: { available: false } });
  });

  it("returns an error when the plan can't be read", async () => {
    mocks.hasProAccess.mockRejectedValue(new Error("db down"));
    await expect(getAiAccess()).resolves.toMatchObject({ success: false });
  });
});
