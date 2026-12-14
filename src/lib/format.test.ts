import { describe, expect, it } from "vitest";
import { ago, bytes, money, plural } from "./format";

describe("format", () => {
  it("shows money in the right style", () => {
    expect(money(149900, "INR")).toBe("₹1,49,900");
    expect(money(19, "USD")).toBe("$19");
  });
  it("says how long ago", () => {
    const now = Date.parse("2026-12-14T12:00:00Z");
    expect(ago("2026-12-14T11:59:30Z", now)).toBe("just now");
    expect(ago("2026-12-14T11:00:00Z", now)).toBe("1 h ago");
    expect(ago("2026-12-10T12:00:00Z", now)).toBe("4 days ago");
    expect(ago(null, now)).toBe("never");
  });
  it("sizes and counts", () => {
    expect(bytes(2048)).toBe("2.0 KB");
    expect(plural(1, "user")).toBe("1 user");
    expect(plural(1200, "user")).toBe("1,200 users");
  });
});
