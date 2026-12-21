import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  signOut: vi.fn(),
  verifyPassword: vi.fn(),
  hashPassword: vi.fn(),
  cancelSubscription: vi.fn(),
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    refreshToken: { updateMany: vi.fn() },
    verificationToken: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/auth", () => ({ auth: mocks.auth, signOut: mocks.signOut }));
vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({ subscriptions: { cancel: mocks.cancelSubscription } }),
}));
vi.mock("@/lib/auth/password", () => ({
  verifyPassword: mocks.verifyPassword,
  hashPassword: mocks.hashPassword,
}));

import { changePassword, deleteAccount, type ChangePasswordState } from "@/actions/profile";
import { DEMO_USER_EMAIL } from "@/lib/db/users";

const INITIAL_STATE: ChangePasswordState = { success: false };

function passwordForm(fields: Partial<Record<string, string>> = {}): FormData {
  const formData = new FormData();
  const values = {
    currentPassword: "old-password",
    password: "new-password",
    confirmPassword: "new-password",
    ...fields,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) formData.set(key, value);
  }
  return formData;
}

function signInAs(userId: string | null) {
  mocks.auth.mockResolvedValue(userId ? { user: { id: userId } } : null);
}

beforeEach(() => {
  signInAs("user-1");
  // Interactive transactions run their callback against the same mocked client.
  mocks.prisma.$transaction.mockImplementation(async (arg: unknown) =>
    typeof arg === "function" ? arg(mocks.prisma) : [],
  );
});

describe("changePassword", () => {
  it("refuses when not signed in", async () => {
    signInAs(null);

    const result = await changePassword(INITIAL_STATE, passwordForm());

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    const result = await changePassword(INITIAL_STATE, passwordForm());

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    const result = await changePassword(
      INITIAL_STATE,
      passwordForm({ password: "short", confirmPassword: "different" }),
    );

    expect(result.success).toBe(false);
    expect(result.fieldErrors?.password).toBeDefined();
    expect(mocks.prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("rejects a wrong current password without saving", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ password: "stored-hash" });
    mocks.verifyPassword.mockResolvedValue(false);

    const result = await changePassword(INITIAL_STATE, passwordForm());

    expect(result).toEqual({
      success: false,
      fieldErrors: { currentPassword: ["Current password is incorrect"] },
    });
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("saves the new hash, revokes refresh tokens and signs out", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ password: "stored-hash" });
    mocks.verifyPassword.mockResolvedValue(true);
    mocks.hashPassword.mockResolvedValue("new-hash");

    const result = await changePassword(INITIAL_STATE, passwordForm());

    expect(result).toEqual({ success: true });
    expect(mocks.prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { password: "new-hash" },
    });
    expect(mocks.prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mocks.prisma.$transaction).toHaveBeenCalledOnce();
    expect(mocks.signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in?reset=success" });
  });

  it("returns a generic error when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.prisma.user.findUnique.mockRejectedValue(new Error("db down"));

    const result = await changePassword(INITIAL_STATE, passwordForm());

    expect(result).toEqual({
      success: false,
      error: "Could not change your password. Please try again.",
    });
  });
});

describe("deleteAccount", () => {
  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    const result = await deleteAccount();

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.prisma.user.findUnique).not.toHaveBeenCalled();
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses to delete the demo account", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ email: DEMO_USER_EMAIL });

    const result = await deleteAccount();

    expect(result).toEqual({ success: false, error: "The demo account can't be deleted." });
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("deletes the user and their tokens, then signs out", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ email: "someone@example.com" });

    const result = await deleteAccount();

    expect(result).toEqual({ success: true });
    expect(mocks.prisma.user.delete).toHaveBeenCalledWith({ where: { id: "user-1" } });
    expect(mocks.signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in" });
  });

  it("doesn't call Stripe when the user has no subscription", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ email: "someone@example.com", stripeSubscriptionId: null });

    const result = await deleteAccount();

    expect(result).toEqual({ success: true });
    expect(mocks.cancelSubscription).not.toHaveBeenCalled();
  });

  it("cancels the Stripe subscription before deleting the user", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ email: "someone@example.com", stripeSubscriptionId: "sub_1" });
    const order: string[] = [];
    mocks.cancelSubscription.mockImplementation(async () => {
      order.push("cancel");
    });
    mocks.prisma.$transaction.mockImplementation(async () => {
      order.push("delete");
    });

    const result = await deleteAccount();

    expect(result).toEqual({ success: true });
    expect(mocks.cancelSubscription).toHaveBeenCalledWith("sub_1");
    expect(order).toEqual(["cancel", "delete"]);
  });

  it("keeps the account when canceling the subscription fails", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ email: "someone@example.com", stripeSubscriptionId: "sub_1" });
    mocks.cancelSubscription.mockRejectedValue(new Error("Stripe is down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await deleteAccount();

    expect(result).toEqual({ success: false, error: "Could not delete your account. Please try again." });
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("deletes the account when Stripe no longer has the subscription", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ email: "someone@example.com", stripeSubscriptionId: "sub_gone" });
    mocks.cancelSubscription.mockRejectedValue(Object.assign(new Error("No such subscription"), { code: "resource_missing" }));

    const result = await deleteAccount();

    expect(result).toEqual({ success: true });
    expect(mocks.prisma.user.delete).toHaveBeenCalledWith({ where: { id: "user-1" } });
  });
});
