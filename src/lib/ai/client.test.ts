import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ OpenAI: vi.fn() }));

vi.mock("openai", () => ({ default: mocks.OpenAI }));

const ORIGINAL_KEY = process.env.GEMINI_API_KEY;

async function loadClient() {
  vi.resetModules();
  return import("@/lib/ai/client");
}

beforeEach(() => {
  mocks.OpenAI.mockReset();
  mocks.OpenAI.mockImplementation(function (this: { options: unknown }, options: unknown) {
    this.options = options;
  });
});

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = ORIGINAL_KEY;
});

describe("getAiClient", () => {
  it("throws a clear error when GEMINI_API_KEY is unset or blank", async () => {
    process.env.GEMINI_API_KEY = "   ";
    const { getAiClient } = await loadClient();
    expect(() => getAiClient()).toThrow("GEMINI_API_KEY is not set");
    expect(mocks.OpenAI).not.toHaveBeenCalled();
  });

  it("points the OpenAI SDK at Gemini with the trimmed key, retries and a timeout", async () => {
    process.env.GEMINI_API_KEY = "  test-key  ";
    const { getAiClient, GEMINI_BASE_URL } = await loadClient();

    getAiClient();

    expect(mocks.OpenAI).toHaveBeenCalledWith({
      apiKey: "test-key",
      baseURL: GEMINI_BASE_URL,
      maxRetries: 2,
      timeout: 20_000,
    });
    expect(GEMINI_BASE_URL).toBe("https://generativelanguage.googleapis.com/v1beta/openai");
  });

  it("creates the client once", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const { getAiClient } = await loadClient();
    expect(getAiClient()).toBe(getAiClient());
    expect(mocks.OpenAI).toHaveBeenCalledTimes(1);
  });

  it("uses gemini-3.5-flash-lite", async () => {
    const { AI_MODEL } = await loadClient();
    expect(AI_MODEL).toBe("gemini-3.5-flash-lite");
  });
});
