import type { Currency } from "./format";

// Federal Reserve H.10 (DEXINUS), https://fred.stlouisfed.org/series/DEXINUS
export const REFERENCE_RATE = { inrPerUsd: 92.97, date: "4 Dec 2026" };
const storageKey = "pebblo.admin.aiCost";

export type CostDisplay = { currency: Currency; inrPerUsd: number };

export function validRate(rate: number) {
  return Number.isFinite(rate) && rate > 0 && rate <= 999_999 && Number(rate.toFixed(4)) === rate;
}

export function readCostDisplay(): CostDisplay {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    return {
      currency: saved?.currency === "USD" ? "USD" : "INR",
      inrPerUsd: validRate(saved?.inrPerUsd) ? saved.inrPerUsd : REFERENCE_RATE.inrPerUsd,
    };
  } catch {
    return { currency: "INR", inrPerUsd: REFERENCE_RATE.inrPerUsd };
  }
}

export function saveCostDisplay(display: CostDisplay) {
  try {
    const { currency, inrPerUsd } = display;
    localStorage.setItem(storageKey, JSON.stringify({ currency, inrPerUsd: inrPerUsd === REFERENCE_RATE.inrPerUsd ? undefined : inrPerUsd }));
  } catch {
    // Switching still works for this visit when browser storage is disabled.
  }
}

/** The API always supplies USD. Convert from that amount once, at display time. */
export function costFormatter({ currency, inrPerUsd }: CostDisplay) {
  const format = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency });
  return (usd: number) => format.format(currency === "INR" ? usd * inrPerUsd : usd);
}
