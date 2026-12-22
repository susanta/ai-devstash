import { describe, expect, it } from "vitest";
import { DEFAULT_SIGNED_IN_PATH, getSafeCallbackUrl, isProtectedPath } from "@/lib/auth/routes";

describe("getSafeCallbackUrl", () => {
  it("keeps same-origin relative paths", () => {
    expect(getSafeCallbackUrl("/items/snippets?item=1")).toBe("/items/snippets?item=1");
  });

  it.each([
    ["absolute URL", "https://evil.example.com"],
    ["protocol-relative URL", "//evil.example.com"],
    ["backslash trick", "/\\evil.example.com"],
    ["relative path without slash", "dashboard"],
    ["empty string", ""],
    ["non-string", 42],
    ["undefined", undefined],
  ])("falls back to the dashboard for %s", (_label, value) => {
    expect(getSafeCallbackUrl(value)).toBe(DEFAULT_SIGNED_IN_PATH);
  });
});

describe("isProtectedPath", () => {
  it.each(["/dashboard", "/profile", "/settings", "/favorites", "/items/snippets", "/collections/abc", "/upgrade"])(
    "protects %s",
    (path) => {
      expect(isProtectedPath(path)).toBe(true);
    },
  );

  it.each(["/", "/sign-in", "/dashboards", "/itemsx", "/settingsx", "/favoritesx", "/upgradex", "/register"])(
    "leaves %s public",
    (path) => {
      expect(isProtectedPath(path)).toBe(false);
    },
  );
});
