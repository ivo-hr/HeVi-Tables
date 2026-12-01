import { describe, expect, it } from "vitest";

import { safeNextPath } from "./safe-redirect";

describe("safeNextPath", () => {
  it("keeps same-origin paths", () => {
    expect(safeNextPath("/grupos/abc?tab=1#x")).toBe("/grupos/abc?tab=1#x");
  });

  it.each([
    null,
    "",
    "grupos",
    "//evil.com",
    "/\\evil.com",
    "/\\/evil.com",
    "/%0a/evil.com".replace("%0a", "\n"),
    "https://evil.com"
  ])("rejects %j", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });
});
