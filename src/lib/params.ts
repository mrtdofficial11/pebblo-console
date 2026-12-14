import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

export const PAGE_SIZES = [10, 25, 50, 100] as const;
const DEFAULT_SIZE = PAGE_SIZES[0];

/** List filters kept in the address bar, so a filtered list can be bookmarked or shared with another admin. */
export function useListParams<K extends string>(keys: readonly K[]) {
  const [sp, setSp] = useSearchParams();
  const values = Object.fromEntries(keys.map((k) => [k, sp.get(k) ?? ""])) as Record<K, string>;
  const requestedPage = Number(sp.get("page"));
  const page = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 10_000 ? requestedPage : 1;
  const pageSize = PAGE_SIZES.find((size) => size === Number(sp.get("size"))) ?? DEFAULT_SIZE;
  const set = useCallback(
    (patch: Partial<Record<K | "page" | "size", string | number>>) =>
      setSp(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            const isDefault = v === "" || v === undefined || (k === "page" && v === 1) || (k === "size" && v === DEFAULT_SIZE);
            if (isDefault) next.delete(k);
            else next.set(k, String(v));
          }
          if (!("page" in patch)) next.delete("page");
          return next;
        },
        { replace: true },
      ),
    [setSp],
  );
  return { values, page, pageSize, set };
}

/** Props for <Pager> from a list answer and the address-bar setter. */
export const pagerProps = (d: { page: number; pages: number; total: number; pageSize: number }, set: (p: { page?: number; size?: number }) => void) => ({
  page: d.page,
  pages: d.pages,
  total: d.total,
  pageSize: d.pageSize,
  onPage: (p: number) => set({ page: p }),
  onPageSize: (n: number) => set({ size: n }),
});
