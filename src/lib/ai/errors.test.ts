import OpenAI from "openai";
import { describe, expect, it } from "vitest";

import {
  AI_BUSY_ERROR,
  AI_UNAVAILABLE_ERROR,
  AI_UNREACHABLE_ERROR,
  getAiErrorLogDetails,
  getAiErrorMessage,
} from "@/lib/ai/errors";

const headers = new Headers();

describe("getAiErrorMessage", () => {
  it("says AI is busy for quota (429) and overload (503) errors", () => {
    expect(getAiErrorMessage(new OpenAI.RateLimitError(429, { status: "RESOURCE_EXHAUSTED" }, "quota", headers))).toBe(
      AI_BUSY_ERROR,
    );
    expect(getAiErrorMessage(new OpenAI.InternalServerError(503, { status: "UNAVAILABLE" }, "high demand", headers))).toBe(
      AI_BUSY_ERROR,
    );
  });

  it("says the service couldn't be reached for connection errors and timeouts", () => {
    expect(getAiErrorMessage(new OpenAI.APIConnectionError({ message: "socket hang up" }))).toBe(AI_UNREACHABLE_ERROR);
    expect(getAiErrorMessage(new OpenAI.APIConnectionTimeoutError({ message: "timed out" }))).toBe(AI_UNREACHABLE_ERROR);
  });

  it("says AI is unavailable for a bad key (Gemini's 400), auth, missing model and unknown errors", () => {
    expect(getAiErrorMessage(new OpenAI.BadRequestError(400, { message: "Please pass a valid API key" }, "bad", headers))).toBe(
      AI_UNAVAILABLE_ERROR,
    );
    expect(getAiErrorMessage(new OpenAI.AuthenticationError(401, undefined, "auth", headers))).toBe(AI_UNAVAILABLE_ERROR);
    expect(getAiErrorMessage(new OpenAI.NotFoundError(404, undefined, "model", headers))).toBe(AI_UNAVAILABLE_ERROR);
    expect(getAiErrorMessage(new Error("GEMINI_API_KEY is not set"))).toBe(AI_UNAVAILABLE_ERROR);
    expect(getAiErrorMessage("weird")).toBe(AI_UNAVAILABLE_ERROR);
  });

  it("never returns the provider's message", () => {
    const message = getAiErrorMessage(new OpenAI.BadRequestError(400, undefined, "project 123 model gemini-x", headers));
    expect(message).not.toContain("project 123");
  });
});

describe("getAiErrorLogDetails", () => {
  it("keeps the status and name of API errors", () => {
    expect(getAiErrorLogDetails(new OpenAI.RateLimitError(429, undefined, "quota", headers))).toMatchObject({
      name: "RateLimitError",
      status: 429,
    });
  });

  it("keeps the name and message of other errors", () => {
    expect(getAiErrorLogDetails(new Error("GEMINI_API_KEY is not set"))).toEqual({
      name: "Error",
      message: "GEMINI_API_KEY is not set",
    });
  });
});
