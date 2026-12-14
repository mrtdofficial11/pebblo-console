import { useState } from "react";
import { cx } from "./ui";

/** Inspect a bar by pointer or move through the series with the arrow keys. */
export function BarChart({
  data,
  format,
  label,
  height = 176,
  tone = "primary",
  tickEvery,
}: {
  data: { key: string; label: string; value: number; note?: string }[];
  format: (v: number) => string;
  /** What the chart shows, for screen readers. */
  label: string;
  height?: number;
  tone?: "primary" | "danger";
  /** Show every nth label under the bars (default: about 6 labels). */
  tickEvery?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const active = hover !== null ? data[hover] : undefined;
  const tickCount = Math.min(6, data.length);
  const ticks = new Set(Array.from({ length: tickCount }, (_, i) => Math.round(i * (data.length - 1) / Math.max(1, tickCount - 1))));
  const gap = data.length > 45 ? 1 : 3;
  return (
    <div className="relative [container-type:inline-size]" onMouseLeave={() => setHover(null)}>
      <div className="mb-3 flex min-h-4 items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className={active ? "hidden sm:inline" : ""}>{max ? `Peak ${format(max)}` : "No activity"}</span>
        <span className="font-medium tabular-nums text-foreground" aria-live="polite">
          {active && `${active.label} · ${format(active.value)}${active.note ? ` · ${active.note}` : ""}`}
        </span>
      </div>
      <div
        role="list"
        aria-label={label}
        className="flex items-end border-b border-border"
        style={{
          height,
          gap,
          background: "linear-gradient(to bottom, hsl(var(--border) / 0.65) 1px, transparent 1px) 0 0 / 100% 25%",
        }}
      >
        {data.map((d, i) => (
          <div
            key={d.key}
            role="listitem"
            tabIndex={i === 0 ? 0 : -1}
            aria-label={`${d.label}, ${format(d.value)}${d.note ? `, ${d.note}` : ""}`}
            onPointerEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onKeyDown={(event) => {
              const el = event.currentTarget;
              if (event.key === "ArrowRight") (el.nextElementSibling as HTMLElement | null)?.focus();
              if (event.key === "ArrowLeft") (el.previousElementSibling as HTMLElement | null)?.focus();
            }}
            className="group flex h-full min-w-0 flex-1 cursor-default items-end justify-center"
          >
            <div
              className={cx(
                "w-full max-w-14 rounded-t-[4px] transition-opacity",
                tone === "danger" ? "bg-danger" : "bg-primary",
                hover === i ? "opacity-100" : active ? "opacity-40" : "opacity-80",
              )}
              style={{ height: max ? `${Math.max(d.value ? 2 : 0, (d.value / max) * 100)}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="chart-ticks mt-2 flex text-[11px] text-muted-foreground" style={{ gap }} aria-hidden>
        {data.map((d, i) => (
          <span key={d.key} className="flex min-w-0 flex-1 justify-center whitespace-nowrap first:justify-start last:justify-end">
            {(tickEvery ? i % tickEvery === 0 : ticks.has(i)) && <span>{d.label}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
