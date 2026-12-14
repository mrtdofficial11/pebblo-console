import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { AuditList } from "../components/AuditList";
import { OrdersTable } from "../components/OrdersTable";
import { TypeBadge } from "../components/TypeBadge";
import { Badge, Button, Card, ConfirmDialog, ErrorNote, Field, Input, KeyValue, Loading, PageHeader, Table, Td } from "../components/ui";
import { api, download } from "../lib/api";
import { date, dateTime, money, titleCase } from "../lib/format";
import { useIsAdmin } from "../lib/session";
import type { Meter, WorkspaceDetail } from "../lib/types";

type Action = "grant" | "comp" | "endComp" | "cancel" | "undo" | "down" | "pauseAi" | "resumeAi" | null;
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

function MeterRow({ label, m }: { label: string; m: Meter }) {
  const pct = m.total ? Math.min(100, Math.round((m.used / m.total) * 100)) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {m.used} / {m.total}
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-muted">
        <div className={`h-1.5 rounded-full ${pct >= 100 ? "bg-danger" : pct >= 80 ? "bg-warn" : "bg-primary"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function WorkspacePage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["workspace", id],
    queryFn: () => api.get<WorkspaceDetail>(`/admin/workspaces/${id}`),
  });
  const [action, setAction] = useState<Action>(null);
  const [credits, setCredits] = useState("100");
  const [fixes, setFixes] = useState("0");
  const [plan, setPlan] = useState<"starter" | "pro" | "agency">("pro");
  const [until, setUntil] = useState(inDays(30));
  const [down, setDown] = useState<{
    plan: "starter" | "pro" | "agency";
    cycle: "monthly" | "annual";
  }>({ plan: "starter", cycle: "monthly" });
  const isAdmin = useIsAdmin();
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["workspace", id] }), qc.invalidateQueries({ queryKey: ["workspaces"] }), qc.invalidateQueries({ queryKey: ["overview"] })]);
  const run = async (fn: () => Promise<unknown>, done: string) => {
    await fn();
    toast.success(done);
    await refresh();
  };

  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  const w = q.data;
  const s = w.subscription;
  const paid = s.plan !== "free" && s.paidVia !== null && s.status !== "past_due";

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {w.name}
            <TypeBadge type={w.members.filter((m) => m.status === "active").length > 1 ? "team" : "individual"} />
          </span>
        }
        sub={
          <>
            Created {date(w.createdAt)} · <code className="text-xs">{w.id}</code>
          </>
        }
        actions={
          isAdmin && (
            <>
              <Button tone="primary" onClick={() => setAction("grant")}>
                Give credits
              </Button>
              {s.complimentary ? (
                <Button onClick={() => setAction("endComp")}>End complimentary plan</Button>
              ) : (
                <Button onClick={() => setAction("comp")} disabled={paid} title={paid ? "They pay for their plan" : undefined}>
                  Give a plan
                </Button>
              )}
            </>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Plan">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-lg font-semibold">{titleCase(s.plan)}</span>
            {s.complimentary && <Badge tone="primary">Complimentary</Badge>}
            {s.status !== "active" && !s.complimentary && <Badge tone={s.status === "past_due" ? "danger" : "warn"}>{titleCase(s.status)}</Badge>}
          </div>
          <KeyValue
            rows={[
              ["Billing", s.plan === "free" ? "—" : `${titleCase(s.cycle)} in ${s.currency}`],
              ["Paid via", s.paidVia === "gateway" ? "Razorpay / Stripe" : s.paidVia === "mock" ? "Test payments" : s.plan === "free" ? "—" : "Nothing (complimentary)"],
              ["Period", `${date(s.periodStart)} – ${date(s.renewsAt)}`],
              [s.complimentary || s.status === "cancelling" ? "Ends" : "Renews", dateTime(s.renewsAt)],
              ...(s.cancelReason ? ([["Note", s.cancelReason]] as [string, string][]) : []),
              ...(s.graceUntil ? ([["Grace until", dateTime(s.graceUntil)]] as [string, string][]) : []),
              ...(s.scheduledChange ? ([["Scheduled", `${titleCase(s.scheduledChange.plan)} from ${date(s.scheduledChange.at)}`]] as [string, string][]) : []),
            ]}
          />
          {isAdmin && s.paidVia === "gateway" && s.plan !== "free" && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {s.status === "cancelling" ? (
                <Button onClick={() => setAction("undo")}>Undo cancellation</Button>
              ) : (
                <>
                  <Button onClick={() => setAction("down")}>Move to a cheaper plan</Button>
                  <Button tone="danger" onClick={() => setAction("cancel")}>
                    Cancel renewal
                  </Button>
                </>
              )}
              <p className="w-full text-xs text-muted-foreground">No refunds once paid: changes start at the next renewal. Moving up is paid by the customer at checkout.</p>
            </div>
          )}
        </Card>
        <Card title="Usage this period">
          <div className="space-y-3">
            <MeterRow label="Builder credits" m={w.usage.credits} />
            <MeterRow label="Launch Checks" m={w.usage.scans} />
            <MeterRow label="AI fixes" m={w.usage.aiFixes} />
            <MeterRow label="Projects" m={w.usage.projects} />
            <MeterRow label="Seats" m={w.usage.seats} />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Extra balance (bought or given): {w.bonus.credits} credits, {w.bonus.aiFixes} AI fixes. Resets {date(w.usage.resetsAt)}.
            {w.usage.creditCap !== null && ` Monthly credit cap: ${w.usage.creditCap}.`}
          </p>
        </Card>
      </div>

      <Card
        title="AI"
        className="mt-6"
        actions={
          isAdmin &&
          (w.aiPaused ? (
            <Button onClick={() => setAction("resumeAi")}>Turn AI back on</Button>
          ) : (
            <Button tone="danger" onClick={() => setAction("pauseAi")}>
              Pause AI
            </Button>
          ))
        }
      >
        {w.aiPaused ? (
          <p className="text-sm text-danger">
            Paused {dateTime(w.aiPaused.at)}: {w.aiPaused.reason ?? "No reason given"}. The builder and AI fixes are off here; everything else works.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            AI is on. See what it costs on the{" "}
            <Link to="/ai" className="underline">
              AI usage
            </Link>{" "}
            page.
          </p>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title={`Members (${w.members.length})`} flush>
          <Table head={["Person", "Role"]} empty={!w.members.length}>
            {w.members.map((m) => (
              <tr key={m.id}>
                <Td>
                  {m.userId ? (
                    <Link to={`/users/${m.userId}`} className="font-medium hover:underline">
                      {m.name ?? m.email}
                    </Link>
                  ) : (
                    <span>{m.email}</span>
                  )}
                  <div className="text-xs text-muted-foreground">{m.email}</div>
                </Td>
                <Td>
                  {titleCase(m.role)}
                  {m.status === "invited" && <span className="text-muted-foreground"> (invited)</span>}
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
        <Card title={`Projects (${w.projects.length})`} flush>
          <Table head={["Project", "Score", "Live"]} empty={!w.projects.length}>
            {w.projects.map((p) => (
              <tr key={p.id}>
                <Td>
                  <Link to={`/projects/${p.id}`} className="font-medium hover:underline">
                    {p.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {titleCase(p.source)} · updated {date(p.updatedAt)}
                  </div>
                </Td>
                <Td className="tabular-nums">{p.score ?? "—"}</Td>
                <Td>
                  {p.takenDown ? (
                    <Badge tone="danger">Taken down</Badge>
                  ) : p.liveUrl ? (
                    <a href={p.liveUrl} target="_blank" rel="noreferrer noopener" className="text-xs text-primary hover:underline">
                      {p.liveUrl.replace(/^https?:\/\//, "")}
                    </a>
                  ) : (
                    "—"
                  )}
                </Td>
              </tr>
            ))}
          </Table>
          {w.projects.some((p) => p.liveUrl) && (
            <p className="px-5 py-3 text-xs text-muted-foreground">
              {isAdmin ? "Manage sites in " : "Review sites in "}
              <Link to={`/sites?q=${encodeURIComponent(w.projects.find((p) => p.liveUrl)?.name ?? "")}`} className="underline">
                Published sites
              </Link>
              .
            </p>
          )}
        </Card>
      </div>

      {isAdmin && (
        <>
          <Card title="Payments" className="mt-6" flush>
            <OrdersTable orders={w.orders} />
          </Card>
          <Card title="Invoices" className="mt-6" flush>
            <Table head={["Number", "Date", "What", "Total", "Status", ""]} empty={!w.invoices.length}>
              {w.invoices.map((i) => (
                <tr key={i.id}>
                  <Td className="font-mono text-xs">{i.number}</Td>
                  <Td>{date(i.createdAt)}</Td>
                  <Td>{i.item}</Td>
                  <Td className="tabular-nums">{money(i.total, i.currency)}</Td>
                  <Td>{titleCase(i.status)}</Td>
                  <Td>
                    <button
                      className="rounded p-1 hover:bg-muted"
                      aria-label={`Download invoice ${i.number}`}
                      onClick={() => download(`/admin/invoices/${i.id}/pdf`, `${i.number}.pdf`).catch((e: Error) => toast.error(e.message))}
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </Td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}
      <Card title="Admin actions on this workspace" className="mt-6">
        <AuditList items={w.audit} />
      </Card>

      <ConfirmDialog
        open={action === "grant"}
        title="Give credits or AI fixes"
        body="Added to their extra balance: it lasts until used, like a bought pack. No invoice is made."
        confirmLabel="Give"
        reason={{
          label: "Reason",
          placeholder: "e.g. Sorry for the outage on 12 Dec",
        }}
        onClose={() => setAction(null)}
        onConfirm={(reason) =>
          run(
            () =>
              api.post(`/admin/workspaces/${id}/grant`, {
                credits: Number(credits) || 0,
                aiFixes: Number(fixes) || 0,
                reason,
              }),
            "Added",
          )
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Builder credits">{(fid) => <Input id={fid} type="number" min={0} max={100000} value={credits} onChange={(e) => setCredits(e.target.value)} />}</Field>
          <Field label="AI fixes">{(fid) => <Input id={fid} type="number" min={0} max={1000} value={fixes} onChange={(e) => setFixes(e.target.value)} />}</Field>
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={action === "comp"}
        title="Give a complimentary plan"
        body="Free of charge until the date you choose. Then it moves to Free and the owners get the usual 'plan ended' email. Not possible while they pay for a plan."
        confirmLabel="Give plan"
        reason={{
          label: "Reason",
          placeholder: "e.g. Launch partner, agreed on call",
        }}
        onClose={() => setAction(null)}
        onConfirm={(reason) =>
          run(
            () =>
              api.post(`/admin/workspaces/${id}/complimentary`, {
                plan,
                until: new Date(`${until}T23:59:00`).toISOString(),
                reason,
              }),
            "Plan given",
          )
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Plan">
            {(fid) => (
              <select id={fid} value={plan} onChange={(e) => setPlan(e.target.value as typeof plan)} className="h-9 w-full rounded-input border border-border bg-background px-2 text-sm">
                <option value="starter">Starter</option>
                <option value="pro">Pro</option>
                <option value="agency">Agency</option>
              </select>
            )}
          </Field>
          <Field label="Until">{(fid) => <Input id={fid} type="date" min={inDays(1)} max={inDays(730)} value={until} onChange={(e) => setUntil(e.target.value)} />}</Field>
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={action === "endComp"}
        title="End the complimentary plan now?"
        body="The workspace moves to Free straight away."
        confirmLabel="End plan"
        tone="danger"
        onClose={() => setAction(null)}
        onConfirm={() => run(() => api.post(`/admin/workspaces/${id}/complimentary/end`), "Moved to Free")}
      />
      <ConfirmDialog
        open={action === "cancel"}
        title="Cancel this plan's renewal?"
        body={`${titleCase(s.plan)} stays until ${date(s.renewsAt)}, then the workspace moves to Free. Nothing is refunded. You can undo this before then.`}
        confirmLabel="Cancel renewal"
        tone="danger"
        reason={{
          label: "Reason",
          placeholder: "e.g. Customer asked by email (ticket PB-4012)",
        }}
        onClose={() => setAction(null)}
        onConfirm={(reason) => run(() => api.post(`/admin/workspaces/${id}/plan/cancel`, { reason }), "Renewal cancelled")}
      />
      <ConfirmDialog
        open={action === "undo"}
        title="Undo the cancellation?"
        body={`${titleCase(s.plan)} renews again on ${date(s.renewsAt)} and is charged as usual.`}
        confirmLabel="Undo cancellation"
        onClose={() => setAction(null)}
        onConfirm={() => run(() => api.post(`/admin/workspaces/${id}/plan/undo-cancel`), "Renewal back on")}
      />
      <ConfirmDialog
        open={action === "down"}
        title="Move to a cheaper plan?"
        body={`The change starts at the renewal on ${date(s.renewsAt)}. Until then they keep ${titleCase(s.plan)}, which is already paid.`}
        confirmLabel="Schedule the change"
        reason={{
          label: "Reason",
          placeholder: "e.g. Customer asked to save money",
        }}
        onClose={() => setAction(null)}
        onConfirm={(reason) =>
          run(
            () =>
              api.post(`/admin/workspaces/${id}/plan/downgrade`, {
                ...down,
                reason,
              }),
            "Change scheduled",
          )
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Plan">
            {(fid) => (
              <select
                id={fid}
                value={down.plan}
                onChange={(e) => setDown({ ...down, plan: e.target.value as typeof down.plan })}
                className="h-9 w-full rounded-input border border-border bg-background px-2 text-sm"
              >
                <option value="starter">Starter</option>
                <option value="pro">Pro</option>
                <option value="agency">Agency</option>
              </select>
            )}
          </Field>
          <Field label="Billing">
            {(fid) => (
              <select
                id={fid}
                value={down.cycle}
                onChange={(e) =>
                  setDown({
                    ...down,
                    cycle: e.target.value as typeof down.cycle,
                  })
                }
                className="h-9 w-full rounded-input border border-border bg-background px-2 text-sm"
              >
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
              </select>
            )}
          </Field>
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={action === "pauseAi"}
        title="Pause AI for this workspace?"
        body="The builder and AI fixes stop working here straight away. Projects, sites and Launch Checks keep working. Members see a message to contact support."
        confirmLabel="Pause AI"
        tone="danger"
        reason={{
          label: "Reason",
          placeholder: "e.g. Unusual AI cost, looks automated",
        }}
        onClose={() => setAction(null)}
        onConfirm={(reason) => run(() => api.post(`/admin/workspaces/${id}/ai/pause`, { reason }), "AI paused")}
      />
      <ConfirmDialog
        open={action === "resumeAi"}
        title="Turn AI back on?"
        body="Members can use the builder and AI fixes again."
        confirmLabel="Turn on"
        onClose={() => setAction(null)}
        onConfirm={() => run(() => api.post(`/admin/workspaces/${id}/ai/resume`), "AI is on again")}
      />
    </>
  );
}
