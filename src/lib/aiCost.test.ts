import { afterEach, describe, expect, it, vi } from "vitest";
import { costFormatter, readCostDisplay, REFERENCE_RATE, saveCostDisplay, validRate } from "./aiCost";

describe("AI cost display", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("converts the original dollar estimates and uses the selected currency's grouping", () => {
    const usd = costFormatter({ currency: "USD", inrPerUsd: 85.25 });
    const inr = costFormatter({ currency: "INR", inrPerUsd: 85.25 });
    expect(usd(1500)).toBe("$1,500.00");
    expect(inr(1500)).toBe("₹1,27,875.00");
    expect(inr(0.01)).toBe("₹0.85");
    expect(inr(0)).toBe("₹0.00");
  });

  it("defaults to INR and respects an explicit USD preference", () => {
    expect(readCostDisplay().currency).toBe("INR");
    saveCostDisplay({ currency: "USD", inrPerUsd: REFERENCE_RATE.inrPerUsd });
    expect(readCostDisplay().currency).toBe("USD");
  });

  it("remembers a custom rate and supports resetting it", () => {
    const custom = { currency: "INR", inrPerUsd: 86.1234 } as const;
    saveCostDisplay(custom);
    expect(readCostDisplay()).toEqual(custom);
    saveCostDisplay({ currency: "INR", inrPerUsd: REFERENCE_RATE.inrPerUsd });
    expect(readCostDisplay().inrPerUsd).toBe(REFERENCE_RATE.inrPerUsd);
  });

  it("rejects unusable rates and falls back if browser storage is unavailable", () => {
    for (const rate of [0, -1, Infinity, NaN, 1.12345]) expect(validRate(rate)).toBe(false);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Storage disabled"); });
    expect(readCostDisplay()).toEqual({ currency: "INR", inrPerUsd: REFERENCE_RATE.inrPerUsd });
  });
});
