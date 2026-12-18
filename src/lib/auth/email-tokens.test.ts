import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: {
    verificationToken: { deleteMany: vi.fn(), create: vi.fn(), findFirst: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));

import { isTokenWithinCooldown, issueEmailToken } from "@/lib/auth/email-tokens";
import { hashToken } from "@/lib/auth/tokens";

const NOW = new Date("2026-06-01T12:00:00.000Z");
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  mocks.prisma.verificationToken.deleteMany.mockReturnValue("delete-query");
  mocks.prisma.verificationToken.create.mockReturnValue("create-query");
  mocks.prisma.$transaction.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("issueEmailToken", () => {
  it("replaces the identifier's old token with the hash of a new one in one transaction", async () => {
    const token = await issueEmailToken("password-reset:a@b.dev", HOUR_MS);

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(mocks.prisma.verificationToken.deleteMany).toHaveBeenCalledWith({
      where: { identifier: "password-reset:a@b.dev" },
    });
    expect(mocks.prisma.verificationToken.create).toHaveBeenCalledWith({
      data: {
        identifier: "password-reset:a@b.dev",
        token: hashToken(token),
        expires: new Date(NOW.getTime() + HOUR_MS),
      },
    });
    expect(mocks.prisma.$transaction).toHaveBeenCalledWith(["delete-query", "create-query"]);
  });

  it("returns a different token each time", async () => {
    const first = await issueEmailToken("a@b.dev", HOUR_MS);
    const second = await issueEmailToken("a@b.dev", HOUR_MS);

    expect(first).not.toBe(second);
  });

  it("lets database errors reach the caller", async () => {
    mocks.prisma.$transaction.mockRejectedValue(new Error("connection lost"));

    await expect(issueEmailToken("a@b.dev", HOUR_MS)).rejects.toThrow("connection lost");
  });
});

describe("isTokenWithinCooldown", () => {
  function latestTokenIssuedAgo(ms: number) {
    mocks.prisma.verificationToken.findFirst.mockResolvedValue({
      expires: new Date(NOW.getTime() - ms + HOUR_MS),
    });
  }

  it("is false when the identifier has no token", async () => {
    mocks.prisma.verificationToken.findFirst.mockResolvedValue(null);

    expect(await isTokenWithinCooldown("a@b.dev", HOUR_MS, MINUTE_MS)).toBe(false);
  });

  it("looks up the identifier's latest token", async () => {
    mocks.prisma.verificationToken.findFirst.mockResolvedValue(null);

    await isTokenWithinCooldown("a@b.dev", HOUR_MS, MINUTE_MS);

    expect(mocks.prisma.verificationToken.findFirst).toHaveBeenCalledWith({
      where: { identifier: "a@b.dev" },
      select: { expires: true },
      orderBy: { expires: "desc" },
    });
  });

  it("is true when the latest token was issued within the cooldown", async () => {
    latestTokenIssuedAgo(30 * 1000);

    expect(await isTokenWithinCooldown("a@b.dev", HOUR_MS, MINUTE_MS)).toBe(true);
  });

  it("is false once the cooldown has passed", async () => {
    latestTokenIssuedAgo(MINUTE_MS);

    expect(await isTokenWithinCooldown("a@b.dev", HOUR_MS, MINUTE_MS)).toBe(false);
  });
});
