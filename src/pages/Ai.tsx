import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { BarChart } from "../components/charts";
import { Badge, Button, Card, ConfirmDialog, ErrorNote, Field, Input, Loading, PageHeader, Segmented, Stat, Table, Td } from "../components/ui";
import { costFormatter, readCostDisplay, REFERENCE_RATE, saveCostDisplay, validRate, type CostDisplay } from "../lib/aiCost";
import { api } from "../lib/api";
import { titleCase, type Currency } from "../lib/format";
import type { AiUsage } from "../lib/types";

const tokens = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}K` : String(n));
const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function RateEditor({ rate, onSave }: { rate: number; onSave: (rate: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const reference = rate === REFERENCE_RATE.inrPerUsd;
  return (
    <>
      <button className="text-xs font-medium text-primary hover:underline" onClick={() => setDraft(String(rate))}>
        $1 ≈ ₹{rate.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} · {reference ? REFERENCE_RATE.date : "Custom rate"} · Edit rate
      </button>
      <ConfirmDialog
        open={draft !== null}
        title="Edit USD to INR rate"
        body="This rate applies to all AI cost estimates in this browser, including past days. Billing stays unchanged."
        confirmLabel="Apply rate"
        disabled={!validRate(Number(draft))}
        onClose={() => setDraft(null)}
        onConfirm={async () => onSave(Number(draft))}
      >
        <Field label="Rupees per US dollar" hint="Use a positive rate with up to four decimal places.">
          {(id) => <Input id={id} type="number" inputMode="decimal" min="0.0001" max="999999" step="0.0001" required value={draft ?? ""} onChange={(e) => setDraft(e.target.value)} />}
        </Field>
        <button type="button" className="text-sm text-primary hover:underline" onClick={() => setDraft(String(REFERENCE_RATE.inrPerUsd))}>
          Use Federal Reserve rate · ₹{REFERENCE_RATE.inrPerUsd} on {REFERENCE_RATE.date}
        </button>
      </ConfirmDialog>
    </>
  );
}

export function AiPage() {
  const [display, setDisplay] = useState(readCostDisplay);
  const cost = costFormatter(display);
  const updateDisplay = (patch: Partial<CostDisplay>) => {
    const next = { ...display, ...patch };
    setDisplay(next);
    saveCostDisplay(next);
  };
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["ai", days], queryFn: () => api.get<AiUsage>(`/admin/ai?days=${days}`), placeholderData: (p) => p });
  const [target, setTarget] = useState<{ id: string; name: string; paused: boolean } | null>(null);

  const after = async (msg: string) => {
    toast.success(msg);
    await qc.invalidateQueries({ queryKey: ["ai"] });
  };

  return (
    <>
      <PageHeader
        title="AI usage and cost"
        sub="Estimated costs for builder replies and AI fixes at Claude list prices."
        actions={
          <>
            <Segmented<Currency>
              label="Cost currency"
              value={display.currency}
              onChange={(currency) => updateDisplay({ currency })}
              options={[
                { value: "INR", label: "₹ INR" },
                { value: "USD", label: "$ USD" },
              ]}
            />
            <Segmented
              label="Period"
              value={days}
              onChange={setDays}
              options={[
                { value: "7", label: "7 days" },
                { value: "30", label: "30 days" },
                { value: "90", label: "90 days" },
              ]}
            />
          </>
        }
      />
      {display.currency === "INR" && (
        <div className="-mt-3 mb-4 flex sm:justify-end">
          <RateEditor rate={display.inrPerUsd} onSave={(inrPerUsd) => updateDisplay({ inrPerUsd })} />
        </div>
      )}
      {q.error ? (
        <ErrorNote error={q.error} />
      ) : !q.data ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={`Cost, ${q.data.days} days`} value={cost(q.data.totals.usd)} sub={`${q.data.totals.runs.toLocaleString("en-IN")} AI calls`} />
            <Stat
              label="Last 24 hours"
              value={cost(q.data.totals.last24Usd)}
              tone={q.data.spikes.length ? "warn" : undefined}
              sub={q.data.spikes.length ? `${q.data.spikes.length} unusual jump(s)` : "Nothing unusual"}
            />
            <Stat label="Tokens" value={tokens(q.data.totals.inputTokens + q.data.totals.outputTokens)} sub={`${tokens(q.data.totals.inputTokens)} in · ${tokens(q.data.totals.outputTokens)} out`} />
            <Stat label="AI paused" value={q.data.pausedWorkspaces} sub="workspaces" tone={q.data.pausedWorkspaces ? "danger" : undefined} />
          </div>

          {q.data.spikes.length > 0 && (
            <Card title="Unusual jumps in the last 24 hours" className="mt-6" flush>
              <Table
                head={[
                  "Workspace",
                  { label: "Last 24 h", width: "8rem", align: "right" },
                  { label: "Usual day", width: "8rem", align: "right" },
                  { label: "Calls", width: "6rem", align: "right" },
                  { label: "", width: "9rem", align: "right" },
                ]}
              >
                {q.data.spikes.map((s) => (
                  <tr key={s.id}>
                    <Td>
                      <Link to={`/workspaces/${s.id}`} className="font-medium hover:underline">
                        {s.name}
                      </Link>{" "}
                      <span className="text-xs text-muted-foreground">{titleCase(s.plan)}</span>
                    </Td>
                    <Td className="whitespace-nowrap text-right font-medium tabular-nums text-warn">{cost(s.last24Usd)}</Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">{cost(s.dailyAverageUsd)}</Td>
                    <Td className="text-right tabular-nums">{s.runs}</Td>
                    <Td className="text-right">
                      {s.paused ? (
                        <Badge tone="danger">Paused</Badge>
                      ) : (
                        <Button tone="danger" onClick={() => setTarget({ id: s.id, name: s.name, paused: false })}>
                          Pause AI
                        </Button>
                      )}
                    </Td>
                  </tr>
                ))}
              </Table>
            </Card>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-5">
            <Card title={`Cost per day (${display.currency})`} className="xl:col-span-3">
              <BarChart label={`AI cost per day in ${display.currency}`} format={cost} data={q.data.series.map((d) => ({ key: d.day, label: shortDay(d.day), value: d.usd, note: `${d.runs} calls` }))} />
            </Card>
            <Card title="By model" className="xl:col-span-2" flush>
              <Table head={["Model", { label: "Cost", align: "right" }, { label: "Calls", align: "right" }]} empty={!q.data.models.length}>
                {q.data.models.map((m) => (
                  <tr key={m.model}>
                    <Td className="font-mono text-xs [overflow-wrap:anywhere]">{m.model}</Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">{cost(m.usd)}</Td>
                    <Td className="text-right tabular-nums">{m.runs.toLocaleString("en-IN")}</Td>
                  </tr>
                ))}
              </Table>
            </Card>
          </div>

          <Card title="Workspaces that cost the most" className="mt-6" flush>
            <Table
              className="min-w-[44rem]"
              head={[
                "Workspace",
                { label: "Plan", width: "7rem" },
                { label: "Cost", width: "7rem", align: "right" },
                { label: "Last 24 h", width: "7rem", align: "right" },
                { label: "Calls", width: "6rem", align: "right" },
                { label: "Tokens", width: "7rem", align: "right" },
                { label: "", width: "10rem", align: "right" },
              ]}
              empty={!q.data.top.length}
            >
              {q.data.top.map((w) => (
                <tr key={w.id}>
                  <Td>
                    <Link to={`/workspaces/${w.id}`} className="font-medium hover:underline">
                      {w.name}
                    </Link>
                    {w.paused && (
                      <p className="truncate text-xs text-danger" title={w.paused.reason ?? ""}>
                        Paused: {w.paused.reason}
                      </p>
                    )}
                  </Td>
                  <Td>{titleCase(w.plan)}</Td>
                  <Td className="whitespace-nowrap text-right font-medium tabular-nums">{cost(w.usd)}</Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">{cost(w.last24Usd)}</Td>
                  <Td className="text-right tabular-nums">{w.runs.toLocaleString("en-IN")}</Td>
                  <Td className="text-right tabular-nums">{tokens(w.inputTokens + w.outputTokens)}</Td>
                  <Td className="text-right">
                    {w.paused ? (
                      <Button onClick={() => setTarget({ id: w.id, name: w.name, paused: true })}>Turn AI on</Button>
                    ) : (
                      <Button tone="danger" onClick={() => setTarget({ id: w.id, name: w.name, paused: false })}>
                        Pause AI
                      </Button>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          </Card>
          <p className="mt-3 text-xs text-muted-foreground">Estimates exclude prompt caching discounts. Refer to your Anthropic invoice for actual charges.</p>
        </>
      )}

      <ConfirmDialog
        open={!!target && !target.paused}
        title={`Pause AI for ${target?.name ?? ""}?`}
        body="The builder and AI fixes stop working there straight away. Projects, sites and Launch Checks keep working."
        confirmLabel="Pause AI"
        tone="danger"
        reason={{ label: "Reason", placeholder: "e.g. Unusual AI cost, looks automated" }}
        onClose={() => setTarget(null)}
        onConfirm={async (reason) => {
          await api.post(`/admin/workspaces/${target!.id}/ai/pause`, { reason });
          await after("AI paused");
        }}
      />
      <ConfirmDialog
        open={!!target?.paused}
        title={`Turn AI back on for ${target?.name ?? ""}?`}
        confirmLabel="Turn on"
        onClose={() => setTarget(null)}
        onConfirm={async () => {
          await api.post(`/admin/workspaces/${target!.id}/ai/resume`);
          await after("AI is on again");
        }}
      />
    </>
  );
}
