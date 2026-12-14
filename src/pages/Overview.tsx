import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Building2, CheckCircle2, CreditCard, FolderKanban, ListPlus, RefreshCw, ScanLine, TrendingUp, Users, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { BarChart } from "../components/charts";
import { Button, Card, ErrorNote, Loading, PageHeader, Stat } from "../components/ui";
import { api } from "../lib/api";
import { ago, bytes, money, plural } from "../lib/format";
import type { Overview, Plan } from "../lib/types";

const PLAN_NAMES: Record<Plan, string> = { free: "Free", starter: "Starter", pro: "Pro", agency: "Agency" };

export function OverviewPage() {
  const q = useQuery({ queryKey: ["overview"], queryFn: () => api.get<Overview>("/admin/overview"), refetchInterval: 60_000 });
  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  const o = q.data;
  const format = (value: number) => value.toLocaleString("en-IN");
  const maxPlanCount = Math.max(1, ...Object.values(o.plans.byPlan));

  const checks: { ok: boolean; text: string; to: string }[] = [
    { ok: o.alertsFiring === 0, text: o.alertsFiring ? plural(o.alertsFiring, "active alert") : "No alerts firing", to: "/system" },
    { ok: o.jobsFailing === 0, text: o.jobsFailing ? plural(o.jobsFailing, "failing background job") : "Background jobs healthy", to: "/system" },
    { ok: o.email.givenUp === 0, text: o.email.givenUp ? plural(o.email.givenUp, "undelivered email") : `Emails flowing (${o.email.waiting} waiting)`, to: "/system" },
    {
      ok: !!o.lastBackup && o.lastBackup.status === "ok",
      text: o.lastBackup ? `Last backup ${o.lastBackup.status}, ${ago(o.lastBackup.at)} (${bytes(o.lastBackup.bytes)})` : "No backups yet (set BACKUPS=on)",
      to: "/system",
    },
    { ok: o.support.undelivered === 0, text: o.support.undelivered ? plural(o.support.undelivered, "undelivered support message") : "Support messages delivered", to: "/support" },
    { ok: o.failedPayments7 === 0, text: o.failedPayments7 ? `${plural(o.failedPayments7, "failed payment")} this week` : "No failed payments this week", to: "/payments?status=failed" },
    { ok: o.plans.pastDue === 0, text: o.plans.pastDue ? `${plural(o.plans.pastDue, "plan")} past due` : "No plans past due", to: "/workspaces" },
  ].filter((c) => o.failedPayments7 !== null || !c.to.startsWith("/payments"));

  return (
    <>
      <PageHeader
        title="Overview"
        sub={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Updated {new Date(q.dataUpdatedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
            <span className="hidden sm:inline">· Refreshes every minute</span>
          </span>
        }
        actions={<Button disabled={q.isFetching} onClick={() => void q.refetch()}><RefreshCw className={`h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} /> Refresh</Button>}
      />
      <div className={`grid grid-cols-2 gap-3 ${o.mrr && o.revenue30 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        <Stat icon={Users} label="Users" value={format(o.users.total)} sub={`+${format(o.users.new7)} this week · +${format(o.users.new30)} in 30 days`} />
        <Stat icon={CreditCard} label="Paying workspaces" value={format(o.plans.paying)} sub={`${format(o.plans.complimentary)} complimentary`} />
        {o.mrr && o.revenue30 && (
          <>
            <Stat icon={TrendingUp} label="Monthly recurring" value={money(o.mrr.INR, "INR")} sub={o.mrr.USD ? `+ ${money(o.mrr.USD, "USD")}` : "From paid plans"} tone="ok" />
            <Stat icon={Wallet} label="Revenue, 30 days" value={money(o.revenue30.INR, "INR")} sub={`${plural(o.revenue30.payments, "payment")}${o.revenue30.USD ? ` · + ${money(o.revenue30.USD, "USD")}` : ""}`} />
          </>
        )}
        <Stat icon={Building2} label="Workspaces" value={format(o.workspaces)} sub={`${format(o.accounts.individualWorkspaces)} individual · ${format(o.accounts.teamWorkspaces)} team`} />
        <Stat icon={FolderKanban} label="Projects" value={format(o.projects.total)} sub={`${format(o.projects.published)} published · ${format(o.projects.takenDown)} taken down`} />
        <Stat icon={ScanLine} label="Launch Checks" value={format(o.scans7)} sub="Last 7 days" />
        <Stat icon={ListPlus} label="Waitlist" value={format(o.waitlist)} sub={<Link className="text-primary hover:underline" to="/waitlist">View waitlist →</Link>} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="Sign-ups" actions={<span className="text-xs text-muted-foreground">{format(o.users.new30)} in the last 30 days</span>} className="lg:col-span-2">
          <BarChart
            height={148}
            label="Daily sign-ups for the last 30 days"
            format={format}
            data={o.signups.map((d) => ({
              key: d.day,
              label: new Date(`${d.day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
              value: d.n,
            }))}
          />
        </Card>
        <Card title="Plans and accounts">
          <ul className="space-y-3 text-sm">
            {(["starter", "pro", "agency"] as const).map((p) => (
              <li key={p}>
                <Link to={`/workspaces?plan=${p}`} className="grid grid-cols-[3rem_1fr_3rem] items-center gap-3 hover:text-primary">
                  {PLAN_NAMES[p]}
                  <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary/75" style={{ width: `${((o.plans.byPlan[p] ?? 0) / maxPlanCount) * 100}%` }} />
                  </span>
                  <span className="text-right font-medium tabular-nums">{format(o.plans.byPlan[p] ?? 0)}</span>
                </Link>
              </li>
            ))}
            <li className="flex justify-between gap-2 border-t border-border pt-3 text-muted-foreground">
              <Link to="/users?filter=unverified" className="hover:underline">Unconfirmed emails</Link>
              <span className="tabular-nums">{format(o.users.unverified)}</span>
            </li>
            <li className="flex justify-between gap-2 text-muted-foreground">
              <span>Two-factor sign-in on</span>
              <span className="tabular-nums">{format(o.users.twoFactor)}</span>
            </li>
            <li className="flex justify-between gap-2 text-muted-foreground">
              <Link to="/users?filter=suspended" className="hover:underline">Suspended users</Link>
              <span className="tabular-nums">{format(o.users.suspended)}</span>
            </li>
          </ul>
        </Card>
      </div>

      <Card title="Individuals and teams" className="mt-6">
        <div className="grid gap-6 md:grid-cols-2">
          {[
            { label: "Workspaces", solo: o.accounts.individualWorkspaces, team: o.accounts.teamWorkspaces, to: "/workspaces" },
            { label: "People", solo: o.accounts.individuals, team: o.accounts.peopleInTeams, to: "/users" },
          ].map((row) => {
            const all = Math.max(1, row.solo + row.team);
            return (
              <div key={row.label}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{row.label}</span>
                  <span className="text-muted-foreground tabular-nums">{(row.solo + row.team).toLocaleString("en-IN")}</span>
                </div>
                <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${row.solo} individual, ${row.team} in teams`}>
                  <div className="bg-primary/40" style={{ width: `${(row.solo / all) * 100}%` }} />
                  <div className="bg-info" style={{ width: `${(row.team / all) * 100}%` }} />
                </div>
                <div className="mt-2 flex justify-between text-xs">
                  <Link to={`${row.to}?type=individual`} className="flex items-center gap-1.5 hover:underline">
                    <span className="h-2 w-2 rounded-full bg-primary/40" /> Individual {row.solo.toLocaleString("en-IN")}
                  </Link>
                  <Link to={`${row.to}?type=team`} className="flex items-center gap-1.5 hover:underline">
                    <span className="h-2 w-2 rounded-full bg-info" /> Team {row.team.toLocaleString("en-IN")}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Health" actions={<Link to="/support" className="text-xs text-primary hover:underline">{plural(o.support.last7, "support message")} this week →</Link>} className="mt-6">
        <ul className="grid gap-2 sm:grid-cols-2">
          {checks.map((c) => (
            <li key={c.text}>
              <Link to={c.to} className="flex items-center gap-2 rounded-input px-2 py-1.5 text-sm hover:bg-muted">
                {c.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" aria-label="OK" /> : <AlertTriangle className="h-4 w-4 shrink-0 text-warn" aria-label="Needs attention" />}
                {c.text}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
