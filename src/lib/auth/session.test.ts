import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn() }));

vi.mock("@/auth", () => ({ auth: mocks.auth }));

import { getSessionUserId } from "@/lib/auth/session";

describe("getSessionUserId", () => {
  it("returns the signed-in user's id", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" } });

    await expect(getSessionUserId()).resolves.toBe("user-1");
  });

  it("returns null when signed out", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(getSessionUserId()).resolves.toBeNull();
  });

  it("returns null when the session has no user id", async () => {
    mocks.auth.mockResolvedValue({ user: {} });

    await expect(getSessionUserId()).resolves.toBeNull();
  });

  it("returns null when the refresh token was revoked or expired", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    await expect(getSessionUserId()).resolves.toBeNull();
  });
});
