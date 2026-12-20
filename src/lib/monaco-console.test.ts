import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isMonacoCancellationLog } from "@/lib/monaco-console";

/** Same shape as Monaco's CancellationError. */
function cancellationError(): Error {
  const error = new Error("Canceled");
  error.name = "Canceled";
  return error;
}

describe("isMonacoCancellationLog", () => {
  it("matches Monaco's logger reporting a cancellation", () => {
    expect(isMonacoCancellationLog(["%c  ERR", "color: #f33", cancellationError()])).toBe(true);
  });

  it("ignores other errors from Monaco's logger", () => {
    expect(isMonacoCancellationLog(["%c  ERR", "color: #f33", new Error("Worker failed")])).toBe(false);
  });

  it("ignores an error only named Canceled", () => {
    const error = new Error("Request aborted");
    error.name = "Canceled";
    expect(isMonacoCancellationLog(["%c  ERR", "color: #f33", error])).toBe(false);
  });

  it("ignores a cancellation logged by anything but Monaco's logger", () => {
    expect(isMonacoCancellationLog([cancellationError()])).toBe(false);
    expect(isMonacoCancellationLog(["Save failed", cancellationError()])).toBe(false);
    expect(isMonacoCancellationLog(["%c  ERR", "color: #f33", cancellationError(), "extra"])).toBe(false);
  });

  it("ignores Monaco's warnings", () => {
    expect(isMonacoCancellationLog(["%c WARN", "color: #993", cancellationError()])).toBe(false);
  });
});

describe("ignoreMonacoCancellationLogs", () => {
  const originalError = console.error;
  let spy: ReturnType<typeof vi.fn<typeof console.error>>;

  beforeEach(() => {
    vi.resetModules();
    spy = vi.fn<typeof console.error>();
    console.error = spy;
  });

  afterEach(() => {
    console.error = originalError;
    vi.unstubAllGlobals();
  });

  it("does nothing on the server", async () => {
    const { ignoreMonacoCancellationLogs } = await import("@/lib/monaco-console");

    ignoreMonacoCancellationLogs();

    expect(console.error).toBe(spy);
  });

  it("drops Monaco's cancellation logs and passes everything else through", async () => {
    vi.stubGlobal("window", {});
    const { ignoreMonacoCancellationLogs } = await import("@/lib/monaco-console");

    ignoreMonacoCancellationLogs();
    console.error("%c  ERR", "color: #f33", cancellationError());
    console.error("Save failed", 42);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith("Save failed", 42);
  });

  it("wraps console.error only once", async () => {
    vi.stubGlobal("window", {});
    const { ignoreMonacoCancellationLogs } = await import("@/lib/monaco-console");

    ignoreMonacoCancellationLogs();
    const wrapped = console.error;
    ignoreMonacoCancellationLogs();

    expect(console.error).toBe(wrapped);
  });
});
