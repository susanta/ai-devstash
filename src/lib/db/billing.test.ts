import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));

import {
  findUserIdByCustomerId,
  getBillingUser,
  saveStripeCustomerId,
  updateUserSubscription,
} from "@/lib/db/billing";

describe("getBillingUser", () => {
  it("selects only the billing fields of the given user", async () => {
    const user = {
      id: "user-1",
      email: "ada@example.com",
      name: "Ada",
      isPro: false,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
    };
    mocks.prisma.user.findUnique.mockResolvedValue(user);

    await expect(getBillingUser("user-1")).resolves.toEqual(user);
    expect(mocks.prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: "user-1" },
      select: {
        id: true,
        email: true,
        name: true,
        isPro: true,
        stripeCustomerId: true,
        stripeSubscriptionId: true,
      },
    });
  });
});

describe("saveStripeCustomerId", () => {
  it("only writes the id when none is stored yet, then returns the stored id", async () => {
    mocks.prisma.user.updateMany.mockResolvedValue({ count: 1 });
    mocks.prisma.user.findUnique.mockResolvedValue({ stripeCustomerId: "cus_new" });

    await expect(saveStripeCustomerId("user-1", "cus_new")).resolves.toBe("cus_new");
    expect(mocks.prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: "user-1", stripeCustomerId: null },
      data: { stripeCustomerId: "cus_new" },
    });
  });

  it("returns the id another request stored first", async () => {
    mocks.prisma.user.updateMany.mockResolvedValue({ count: 0 });
    mocks.prisma.user.findUnique.mockResolvedValue({ stripeCustomerId: "cus_first" });

    await expect(saveStripeCustomerId("user-1", "cus_new")).resolves.toBe("cus_first");
  });

  it("returns null when the user no longer exists", async () => {
    mocks.prisma.user.updateMany.mockResolvedValue({ count: 0 });
    mocks.prisma.user.findUnique.mockResolvedValue(null);

    await expect(saveStripeCustomerId("user-1", "cus_new")).resolves.toBeNull();
  });
});

describe("findUserIdByCustomerId", () => {
  it("finds the user by their unique Stripe customer id", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ id: "user-1" });

    await expect(findUserIdByCustomerId("cus_1")).resolves.toBe("user-1");
    expect(mocks.prisma.user.findUnique).toHaveBeenCalledWith({
      where: { stripeCustomerId: "cus_1" },
      select: { id: true },
    });
  });

  it("returns null for an unknown customer", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue(null);

    await expect(findUserIdByCustomerId("cus_unknown")).resolves.toBeNull();
  });
});

describe("updateUserSubscription", () => {
  const data = { isPro: true, stripeCustomerId: "cus_1", stripeSubscriptionId: "sub_1" };

  it("writes the subscription state to the user and reports a match", async () => {
    mocks.prisma.user.updateMany.mockResolvedValue({ count: 1 });

    await expect(updateUserSubscription("user-1", data)).resolves.toBe(true);
    expect(mocks.prisma.user.updateMany).toHaveBeenCalledWith({ where: { id: "user-1" }, data });
  });

  it("returns false when no user matched", async () => {
    mocks.prisma.user.updateMany.mockResolvedValue({ count: 0 });

    await expect(updateUserSubscription("user-1", data)).resolves.toBe(false);
  });
});
