import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getItemStats: vi.fn(),
  getCollectionStats: vi.fn(),
  getUserIsPro: vi.fn(),
}));

vi.mock("@/lib/db/items", () => ({ getItemStats: mocks.getItemStats }));
vi.mock("@/lib/db/collections", () => ({ getCollectionStats: mocks.getCollectionStats }));
vi.mock("@/lib/db/users", () => ({ getUserIsPro: mocks.getUserIsPro }));

import {
  COLLECTION_LIMIT_ERROR,
  canAccessItemType,
  ITEM_LIMIT_ERROR,
  getCollectionLimitError,
  getItemLimitError,
  hasProAccess,
  isOverLimit,
  isProGatingEnabled,
} from "@/lib/billing/usage-limits";
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/pricing";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("limit messages", () => {
  it("name the free plan limits", () => {
    expect(ITEM_LIMIT_ERROR).toBe("Free plan limit reached: 50 items. Upgrade to Pro for unlimited items.");
    expect(COLLECTION_LIMIT_ERROR).toBe(
      "Free plan limit reached: 3 collections. Upgrade to Pro for unlimited collections.",
    );
  });
});

describe("isProGatingEnabled", () => {
  it.each(["true", "TRUE", " True ", "\ttrue\n"])("is on for %j", (value) => {
    vi.stubEnv("PRO_GATING_ENABLED", value);
    expect(isProGatingEnabled()).toBe(true);
  });

  it.each(["", " ", "false", "yes", "1", "on", "truee"])("is off for %j", (value) => {
    vi.stubEnv("PRO_GATING_ENABLED", value);
    expect(isProGatingEnabled()).toBe(false);
  });

  it("is off when unset", () => {
    vi.stubEnv("PRO_GATING_ENABLED", undefined);
    expect(isProGatingEnabled()).toBe(false);
  });
});

describe("isOverLimit", () => {
  it("is false below the limit for free users", () => {
    expect(isOverLimit(49, 50, false)).toBe(false);
    expect(isOverLimit(0, 3, false)).toBe(false);
  });

  it("is true at the limit for free users", () => {
    expect(isOverLimit(50, 50, false)).toBe(true);
    expect(isOverLimit(3, 3, false)).toBe(true);
  });

  it("is true over the limit for free users", () => {
    expect(isOverLimit(60, 50, false)).toBe(true);
  });

  it("is always false for Pro users", () => {
    expect(isOverLimit(49, 50, true)).toBe(false);
    expect(isOverLimit(50, 50, true)).toBe(false);
    expect(isOverLimit(1000, 50, true)).toBe(false);
  });
});

describe("hasProAccess", () => {
  it("is true while gating is off, without reading the user", async () => {
    vi.stubEnv("PRO_GATING_ENABLED", undefined);

    await expect(hasProAccess("user-1")).resolves.toBe(true);
    expect(mocks.getUserIsPro).not.toHaveBeenCalled();
  });

  it.each([true, false])("returns the user's Pro flag (%s) when gating is on", async (isPro) => {
    vi.stubEnv("PRO_GATING_ENABLED", "true");
    mocks.getUserIsPro.mockResolvedValue(isPro);

    await expect(hasProAccess("user-1")).resolves.toBe(isPro);
    expect(mocks.getUserIsPro).toHaveBeenCalledWith("user-1");
  });
});

describe("getItemLimitError", () => {
  describe("with gating off", () => {
    beforeEach(() => vi.stubEnv("PRO_GATING_ENABLED", "false"));

    it("allows creating without counting items", async () => {
      await expect(getItemLimitError("user-1")).resolves.toBeNull();
      expect(mocks.getItemStats).not.toHaveBeenCalled();
      expect(mocks.getUserIsPro).not.toHaveBeenCalled();
    });
  });

  describe("with gating on", () => {
    beforeEach(() => vi.stubEnv("PRO_GATING_ENABLED", "true"));

    it("allows Pro users without counting items", async () => {
      mocks.getUserIsPro.mockResolvedValue(true);

      await expect(getItemLimitError("user-1")).resolves.toBeNull();
      expect(mocks.getItemStats).not.toHaveBeenCalled();
    });

    it("allows a free user below the limit", async () => {
      mocks.getUserIsPro.mockResolvedValue(false);
      mocks.getItemStats.mockResolvedValue({ totalItems: FREE_ITEM_LIMIT - 1, favoriteItems: 0 });

      await expect(getItemLimitError("user-1")).resolves.toBeNull();
      expect(mocks.getItemStats).toHaveBeenCalledWith("user-1");
    });

    it("refuses a free user at the limit", async () => {
      mocks.getUserIsPro.mockResolvedValue(false);
      mocks.getItemStats.mockResolvedValue({ totalItems: FREE_ITEM_LIMIT, favoriteItems: 0 });

      await expect(getItemLimitError("user-1")).resolves.toBe(ITEM_LIMIT_ERROR);
    });

    it("refuses a free user already over the limit (after a downgrade)", async () => {
      mocks.getUserIsPro.mockResolvedValue(false);
      mocks.getItemStats.mockResolvedValue({ totalItems: 60, favoriteItems: 5 });

      await expect(getItemLimitError("user-1")).resolves.toBe(ITEM_LIMIT_ERROR);
    });

    it("lets a failed Pro lookup propagate", async () => {
      mocks.getUserIsPro.mockRejectedValue(new Error("db down"));

      await expect(getItemLimitError("user-1")).rejects.toThrow("db down");
    });

    it("lets a failed count propagate", async () => {
      mocks.getUserIsPro.mockResolvedValue(false);
      mocks.getItemStats.mockRejectedValue(new Error("db down"));

      await expect(getItemLimitError("user-1")).rejects.toThrow("db down");
    });
  });
});

describe("getCollectionLimitError", () => {
  describe("with gating off", () => {
    beforeEach(() => vi.stubEnv("PRO_GATING_ENABLED", undefined));

    it("allows creating without counting collections", async () => {
      await expect(getCollectionLimitError("user-1")).resolves.toBeNull();
      expect(mocks.getCollectionStats).not.toHaveBeenCalled();
    });
  });

  describe("with gating on", () => {
    beforeEach(() => vi.stubEnv("PRO_GATING_ENABLED", "true"));

    it("allows Pro users without counting collections", async () => {
      mocks.getUserIsPro.mockResolvedValue(true);

      await expect(getCollectionLimitError("user-1")).resolves.toBeNull();
      expect(mocks.getCollectionStats).not.toHaveBeenCalled();
    });

    it("allows a free user below the limit", async () => {
      mocks.getUserIsPro.mockResolvedValue(false);
      mocks.getCollectionStats.mockResolvedValue({ totalCollections: FREE_COLLECTION_LIMIT - 1, favoriteCollections: 0 });

      await expect(getCollectionLimitError("user-1")).resolves.toBeNull();
      expect(mocks.getCollectionStats).toHaveBeenCalledWith("user-1");
    });

    it("refuses a free user at the limit", async () => {
      mocks.getUserIsPro.mockResolvedValue(false);
      mocks.getCollectionStats.mockResolvedValue({ totalCollections: FREE_COLLECTION_LIMIT, favoriteCollections: 0 });

      await expect(getCollectionLimitError("user-1")).resolves.toBe(COLLECTION_LIMIT_ERROR);
    });

    it("refuses a free user already over the limit (after a downgrade)", async () => {
      mocks.getUserIsPro.mockResolvedValue(false);
      mocks.getCollectionStats.mockResolvedValue({ totalCollections: 5, favoriteCollections: 1 });

      await expect(getCollectionLimitError("user-1")).resolves.toBe(COLLECTION_LIMIT_ERROR);
    });

    it("lets a failed count propagate", async () => {
      mocks.getUserIsPro.mockResolvedValue(false);
      mocks.getCollectionStats.mockRejectedValue(new Error("db down"));

      await expect(getCollectionLimitError("user-1")).rejects.toThrow("db down");
    });
  });
});

describe("canAccessItemType", () => {
  it.each(["snippet", "prompt", "command", "note", "link"])(
    "always allows %s without reading the user",
    async (typeName) => {
      vi.stubEnv("PRO_GATING_ENABLED", "true");

      await expect(canAccessItemType("user-1", typeName)).resolves.toBe(true);
      expect(mocks.getUserIsPro).not.toHaveBeenCalled();
    },
  );

  it.each(["file", "image"])("allows %s for everyone while gating is off", async (typeName) => {
    vi.stubEnv("PRO_GATING_ENABLED", undefined);

    await expect(canAccessItemType("user-1", typeName)).resolves.toBe(true);
    expect(mocks.getUserIsPro).not.toHaveBeenCalled();
  });

  it.each(["file", "image"])("refuses %s for free users when gating is on", async (typeName) => {
    vi.stubEnv("PRO_GATING_ENABLED", "true");
    mocks.getUserIsPro.mockResolvedValue(false);

    await expect(canAccessItemType("user-1", typeName)).resolves.toBe(false);
    expect(mocks.getUserIsPro).toHaveBeenCalledWith("user-1");
  });

  it.each(["file", "image"])("allows %s for Pro users when gating is on", async (typeName) => {
    vi.stubEnv("PRO_GATING_ENABLED", "true");
    mocks.getUserIsPro.mockResolvedValue(true);

    await expect(canAccessItemType("user-1", typeName)).resolves.toBe(true);
  });

  it("lets a failed Pro lookup propagate", async () => {
    vi.stubEnv("PRO_GATING_ENABLED", "true");
    mocks.getUserIsPro.mockRejectedValue(new Error("db down"));

    await expect(canAccessItemType("user-1", "image")).rejects.toThrow("db down");
  });
});
