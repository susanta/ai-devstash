import { describe, expect, it } from "vitest";

import { isSafeHttpUrl } from "@/lib/url";

describe("isSafeHttpUrl", () => {
  it.each(["https://example.com", "http://localhost:3000/path?q=1", "HTTPS://EXAMPLE.COM"])(
    "accepts %s",
    (url) => {
      expect(isSafeHttpUrl(url)).toBe(true);
    },
  );

  it.each([
    "javascript:alert(1)",
    " javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://example.com",
    "mailto:me@example.com",
    "/relative/path",
    "example.com",
    "",
  ])("rejects %j", (url) => {
    expect(isSafeHttpUrl(url)).toBe(false);
  });
});
