import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getSessionUserId: vi.fn(), update: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ getSessionUserId: mocks.getSessionUserId }));

import { NOT_SIGNED_IN_ERROR } from "@/lib/actions/results";
import { runOwnedToggle } from "@/lib/actions/owned-toggle";

const NOT_FOUND = "Not found.";
const FAILED = "Failed.";

function toggle(id: unknown, value: unknown) {
  return runOwnedToggle({
    id,
    value,
    field: "isPinned",
    update: mocks.update,
    notFoundError: NOT_FOUND,
    failError: FAILED,
    logLabel: "Pin failed",
  });
}

describe("runOwnedToggle", () => {
  beforeEach(() => {
    mocks.getSessionUserId.mockResolvedValue("user-1");
    mocks.update.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("refuses when signed out", async () => {
    mocks.getSessionUserId.mockResolvedValue(null);
    expect(await toggle("item-1", true)).toEqual({ success: false, error: NOT_SIGNED_IN_ERROR });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("refuses an empty or non-string id as not found", async () => {
    expect(await toggle("", true)).toEqual({ success: false, error: NOT_FOUND });
    expect(await toggle(7, true)).toEqual({ success: false, error: NOT_FOUND });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("refuses a non-boolean value", async () => {
    expect(await toggle("item-1", "yes")).toEqual({ success: false, error: FAILED });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("saves the value for the user and echoes it under the field name", async () => {
    expect(await toggle("item-1", false)).toEqual({ success: true, data: { id: "item-1", isPinned: false } });
    expect(mocks.update).toHaveBeenCalledWith("user-1", "item-1", false);
  });

  it("returns not found when no row of the user's matched", async () => {
    mocks.update.mockResolvedValue(false);
    expect(await toggle("item-1", true)).toEqual({ success: false, error: NOT_FOUND });
  });

  it("logs and returns the generic error when the update throws", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.update.mockRejectedValue(new Error("db down"));
    expect(await toggle("item-1", true)).toEqual({ success: false, error: FAILED });
    expect(consoleError).toHaveBeenCalledWith("Pin failed", expect.any(Error));
  });
});
