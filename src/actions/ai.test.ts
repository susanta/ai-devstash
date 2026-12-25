import OpenAI from "openai";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUserId: vi.fn(),
  hasProAccess: vi.fn(),
  checkRateLimit: vi.fn(),
  requestAutoTags: vi.fn(),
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

import { generateAutoTags, getAiAccess } from "@/actions/ai";
import { AI_BUSY_ERROR, AI_UNAVAILABLE_ERROR } from "@/lib/ai/errors";
import type { AutoTagInputValues } from "@/lib/validations/ai";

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
