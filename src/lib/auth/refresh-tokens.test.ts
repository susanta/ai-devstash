import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: { refreshToken: { updateMany: vi.fn() } },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));

import { revokeAllUserTokens } from "@/lib/auth/refresh-tokens";

describe("revokeAllUserTokens", () => {
  it("revokes every still-active refresh token of the user", async () => {
    await revokeAllUserTokens("user-1");

    expect(mocks.prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it("runs on the given transaction client instead of the default one", async () => {
    const tx = { refreshToken: { updateMany: vi.fn() } };

    // Only updateMany is used, so a partial delegate stands in for the transaction client.
    await revokeAllUserTokens("user-1", tx as unknown as Parameters<typeof revokeAllUserTokens>[1]);

    expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mocks.prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });
});
