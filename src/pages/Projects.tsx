import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Badge, Card, ErrorNote, KeyValue, ListCard, Loading, PageHeader, Pager, SearchBox, Select, Stat, Table, Td } from "../components/ui";
import { api, qs } from "../lib/api";
import { date, dateTime, titleCase } from "../lib/format";
import { pagerProps, useListParams } from "../lib/params";
import type { Paged, ProjectDetail, ProjectRow } from "../lib/types";

const STATUS: Record<ProjectRow["status"], { label: string; tone: "neutral" | "ok" | "warn" }> = {
  draft: { label: "Draft", tone: "neutral" },
  live: { label: "Live", tone: "ok" },
  needs_attention: { label: "Needs attention", tone: "warn" },
};
const scoreTone = (s: number | null) => (s === null ? "" : s >= 80 ? "text-ok" : s >= 55 ? "text-warn" : "text-danger");
const SEVERITY = { critical: "danger", high: "danger", medium: "warn", low: "neutral" } as const;

export function ProjectsPage() {
  const { values, page, pageSize, set } = useListParams(["q", "status"] as const);
  const q = useQuery({
    queryKey: ["projects", values, page, pageSize],
    queryFn: () => api.get<Paged<ProjectRow>>(`/admin/projects${qs({ q: values.q, status: values.status, page, pageSize })}`),
    placeholderData: (prev) => prev,
  });
  return (
    <>
      <PageHeader title="Projects" sub="Every project in every workspace, with its latest Launch Check score. Read-only: the code stays private to its workspace." />
      <ListCard
        toolbar={
          <>
            <SearchBox value={values.q} onChange={(v) => set({ q: v })} placeholder="Search by project, workspace, address or ID" />
            <Select value={values.status} onChange={(e) => set({ status: e.target.value })} aria-label="Status">
              <option value="">Every status</option>
              <option value="live">Live</option>
              <option value="needs_attention">Needs attention</option>
              <option value="draft">Draft</option>
            </Select>
          </>
        }
        footer={q.data && <Pager {...pagerProps(q.data, set)} />}
      >
        {q.error ? (
          <div className="p-5">
            <ErrorNote error={q.error} />
          </div>
        ) : !q.data ? (
          <div className="px-5">
            <Loading />
          </div>
        ) : (
          <Table
            className="min-w-[50rem]"
            head={[
              "Project",
              { label: "Workspace", width: "20%" },
              { label: "Source", width: "5.5rem" },
              { label: "Status", width: "8.5rem" },
              { label: "Score", width: "4.5rem", align: "center" },
              { label: "Checks", width: "4.5rem", align: "right" },
              { label: "Last check", width: "7.5rem" },
            ]}
            empty={!q.data.items.length}
          >
            {q.data.items.map((p) => (
              <tr key={p.id}>
                <Td>
                  <Link to={`/projects/${p.id}`} className="block truncate font-medium hover:underline" title={p.name}>
                    {p.name}
                  </Link>
                  {p.liveUrl && (
                    <a href={p.liveUrl} target="_blank" rel="noreferrer noopener" className={`block truncate text-xs hover:underline ${p.takenDown ? "text-danger line-through" : "text-primary"}`}>
                      {p.liveUrl.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                </Td>
                <Td>
                  <Link to={`/workspaces/${p.workspaceId}`} className="block truncate hover:underline" title={p.workspace}>
                    {p.workspace}
                  </Link>
                </Td>
                <Td title={titleCase(p.source)} className="truncate">{titleCase(p.source)}</Td>
                <Td>
                  <Badge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Badge>
                </Td>
                <Td className={`text-center font-medium tabular-nums ${scoreTone(p.score)}`}>{p.score ?? "—"}</Td>
                <Td className="text-right tabular-nums">{p.scans}</Td>
                <Td>{p.lastScan ? date(p.lastScan) : "—"}</Td>
              </tr>
            ))}
          </Table>
        )}
      </ListCard>
    </>
  );
}

export function ProjectPage() {
  const { id = "" } = useParams();
  const q = useQuery({ queryKey: ["project", id], queryFn: () => api.get<ProjectDetail>(`/admin/projects/${id}`) });
  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  const p = q.data;
  const open = p.issues.filter((i) => i.status === "open");
  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {p.name}
            {p.takenDown && <Badge tone="danger">Taken down</Badge>}
          </span>
        }
        sub={
          <>
            In{" "}
            <Link to={`/workspaces/${p.workspaceId}`} className="underline">
              {p.workspace}
            </Link>{" "}
            · <code className="text-xs">{p.id}</code>
          </>
        }
      />
      {p.takenDown && (
        <p className="mb-6 rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
          Taken down {dateTime(p.takenDown.at)}: {p.takenDown.reason ?? "No reason given"}.{" "}
          <Link to={`/sites?q=${encodeURIComponent(p.name)}`} className="underline">
            View in Published sites
          </Link>
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Launch Check score" value={<span className={scoreTone(p.score)}>{p.score ?? "—"}</span>} sub={`${p.scans.length} check(s) shown`} />
        <Stat
          label="Open issues"
          value={open.length}
          sub={`${open.filter((i) => i.severity === "critical" || i.severity === "high").length} critical or high`}
          tone={open.some((i) => i.severity === "critical") ? "danger" : undefined}
        />
        <Stat label="AI replies" value={p.ai.runs} sub={`${p.ai.credits} credits${p.ai.last ? ` · last ${date(p.ai.last)}` : ""}`} />
        <Stat label="Status" value={<span className="text-lg">{titleCase(p.status)}</span>} sub={`${titleCase(p.source)} · ${p.platform.toUpperCase()}`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Project">
          <KeyValue
            rows={[
              ["Created", dateTime(p.createdAt)],
              ["Updated", dateTime(p.updatedAt)],
              [
                "By",
                p.createdBy ? (
                  <Link to={`/users/${p.createdBy.id}`} className="hover:underline">
                    {p.createdBy.name}
                  </Link>
                ) : (
                  "—"
                ),
              ],
              [
                "Live at",
                p.liveUrl ? (
                  <a href={p.liveUrl} target="_blank" rel="noreferrer noopener" className="text-primary hover:underline">
                    {p.liveUrl.replace(/^https?:\/\//, "")}
                  </a>
                ) : (
                  "Not published"
                ),
              ],
              ["GitHub", p.github ?? "—"],
            ]}
          />
        </Card>
        <Card title="Launch Checks" className="lg:col-span-2" flush>
          <Table head={["Started", "Trigger", { label: "Score", align: "center" }, "Critical / high / medium / low", "Result"]} empty={!p.scans.length}>
            {p.scans.map((s) => (
              <tr key={s.id}>
                <Td>{dateTime(s.startedAt)}</Td>
                <Td>{titleCase(s.trigger)}</Td>
                <Td className={`text-center font-medium tabular-nums ${scoreTone(s.score)}`}>{s.score ?? "—"}</Td>
                <Td className="tabular-nums">{s.counts ? `${s.counts.critical ?? 0} / ${s.counts.high ?? 0} / ${s.counts.medium ?? 0} / ${s.counts.low ?? 0}` : "—"}</Td>
                <Td>{s.status === "failed" ? <Badge tone="danger">Failed</Badge> : s.status === "running" ? <Badge tone="info">Running</Badge> : <Badge tone="ok">Done</Badge>}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>

      <Card title={`Issues in the latest check (${p.issues.length})`} className="mt-6" flush>
        <Table head={[{ label: "Severity", width: "7rem" }, "Issue", { label: "Area", width: "8rem" }, { label: "Where", width: "14rem" }, { label: "State", width: "6rem" }]} empty={!p.issues.length}>
          {p.issues.map((i) => (
            <tr key={i.id}>
              <Td>
                <Badge tone={SEVERITY[i.severity]}>{titleCase(i.severity)}</Badge>
              </Td>
              <Td className="font-medium">{i.title}</Td>
              <Td>{titleCase(i.category)}</Td>
              <Td className="truncate font-mono text-xs">{i.file ? `${i.file}${i.line ? `:${i.line}` : ""}` : "—"}</Td>
              <Td>{titleCase(i.status)}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
