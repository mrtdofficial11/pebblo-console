import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BarChart } from "../components/charts";
import { Card, ErrorNote, Loading, PageHeader, Segmented, Stat, Table, Td } from "../components/ui";
import { api } from "../lib/api";
import { money } from "../lib/format";
import type { GrowthMonth } from "../lib/types";

const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 1000) / 10}%`);
const inr = (v: number) => money(v, "INR");

export function GrowthPage() {
  const [months, setMonths] = useState<"6" | "12" | "24">("12");
  const q = useQuery({ queryKey: ["growth", months], queryFn: () => api.get<{ months: GrowthMonth[] }>(`/admin/growth?months=${months}`), placeholderData: (p) => p });

  if (q.error) return <ErrorNote error={q.error} />;
  if (!q.data) return <Loading />;
  const rows = q.data.months;
  const now = rows.at(-1);
  if (!now) return <Card title="Growth">No monthly data yet.</Card>;
  const before = rows.at(-2);
  const sum = (k: "signups" | "becamePaying" | "cancellations") => rows.reduce((t, r) => t + r[k], 0);
  const change = (a: number, b: number | undefined) => {
    if (b === undefined) return "First month";
    if (a === b) return "Unchanged from last month";
    if (!b) return "Up from zero last month";
    return `${a > b ? "+" : ""}${Math.round(((a - b) / b) * 100)}% vs last month`;
  };
  const bars = (pick: (r: GrowthMonth) => number) => rows.map((r) => ({ key: r.month, label: monthLabel(r.month), value: pick(r) }));

  return (
    <>
      <PageHeader
        title="Growth"
        sub="Month by month, in UTC. MRR counts plan payments still covering the month's end (annual plans as a twelfth). Test payments are left out."
        actions={
          <Segmented
            label="Months"
            value={months}
            onChange={setMonths}
            options={[
              { value: "6", label: "6 months" },
              { value: "12", label: "12 months" },
              { value: "24", label: "24 months" },
            ]}
          />
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="MRR now" value={inr(now.mrr.INR)} sub={`${now.mrr.USD ? `+ ${money(now.mrr.USD, "USD")} · ` : ""}${change(now.mrr.INR, before?.mrr.INR)}`} tone="ok" />
        <Stat label="Sign-ups this month" value={now.signups} sub={change(now.signups, before?.signups)} />
        <Stat label="Free → paid" value={pct(sum("signups") ? sum("becamePaying") / sum("signups") : null)} sub={`of ${sum("signups")} sign-ups in the period`} />
        <Stat label="Cancellations" value={sum("cancellations")} sub={`in the period · ${now.cancellations} this month`} tone={now.cancellations ? "warn" : undefined} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="MRR (₹)">
          <BarChart label="Monthly recurring revenue in rupees" format={inr} data={bars((r) => r.mrr.INR)} />
        </Card>
        <Card title="Revenue collected (₹)">
          <BarChart label="Revenue collected per month in rupees" format={inr} data={bars((r) => r.revenue.INR)} />
        </Card>
        <Card title="Sign-ups">
          <BarChart label="Sign-ups per month" format={(v) => v.toLocaleString("en-IN")} data={bars((r) => r.signups)} />
        </Card>
        <Card title="Sign-up → first Launch Check">
          <BarChart label="Share of each month's sign-ups who ran a Launch Check" format={(v) => `${v}%`} data={bars((r) => Math.round((r.activation ?? 0) * 100))} />
        </Card>
      </div>

      <Card title="Every month" className="mt-6" flush>
        <Table
          className="min-w-[48rem]"
          head={[
            "Month",
            { label: "Sign-ups", align: "right" },
            { label: "Ran a check", align: "right" },
            { label: "Became paying", align: "right" },
            { label: "Free → paid", align: "right" },
            { label: "New paying workspaces", align: "right" },
            { label: "Cancellations", align: "right" },
            { label: "Revenue", align: "right" },
            { label: "MRR", align: "right" },
          ]}
        >
          {[...rows].reverse().map((r) => (
            <tr key={r.month}>
              <Td className="font-medium">{monthLabel(r.month)}</Td>
              <Td className="text-right tabular-nums">{r.signups}</Td>
              <Td className="text-right tabular-nums">
                {r.ranLaunchCheck} <span className="text-xs text-muted-foreground">({pct(r.activation)})</span>
              </Td>
              <Td className="text-right tabular-nums">{r.becamePaying}</Td>
              <Td className="text-right tabular-nums">{pct(r.conversion)}</Td>
              <Td className="text-right tabular-nums">{r.newPayingWorkspaces}</Td>
              <Td className="text-right tabular-nums">{r.cancellations}</Td>
              <Td className="text-right tabular-nums">
                {inr(r.revenue.INR)}
                {r.revenue.USD ? <span className="block text-xs text-muted-foreground">+ {money(r.revenue.USD, "USD")}</span> : null}
              </Td>
              <Td className="text-right tabular-nums">
                {inr(r.mrr.INR)}
                {r.mrr.USD ? <span className="block text-xs text-muted-foreground">+ {money(r.mrr.USD, "USD")}</span> : null}
              </Td>
            </tr>
          ))}
        </Table>
        <p className="px-5 py-3 text-xs text-muted-foreground">
          "Became paying" and "Ran a check" count people by the month they signed up, so recent months keep rising as those people convert. Cancellations are plans set to cancel in that month.
        </p>
      </Card>
    </>
  );
}
