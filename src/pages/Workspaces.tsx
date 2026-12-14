import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { TypeBadge } from "../components/TypeBadge";
import { Badge, ErrorNote, ListCard, Loading, PageHeader, Pager, SearchBox, Segmented, Select, Table, Td } from "../components/ui";
import { api, qs } from "../lib/api";
import { date, titleCase } from "../lib/format";
import { useOverview } from "../lib/overview";
import { pagerProps, useListParams } from "../lib/params";
import type { Paged, WorkspaceRow } from "../lib/types";

export function WorkspacesPage() {
  const { values, page, pageSize, set } = useListParams(["q", "plan", "type"] as const);
  const o = useOverview().data;
  const q = useQuery({
    queryKey: ["workspaces", values, page, pageSize],
    queryFn: () => api.get<Paged<WorkspaceRow>>(`/admin/workspaces${qs({ q: values.q, plan: values.plan, type: values.type, page, pageSize })}`),
    placeholderData: (prev) => prev,
  });
  return (
    <>
      <PageHeader title="Workspaces & plans" sub="Team workspaces have two or more active members." />
      <ListCard
        toolbar={
          <>
            <Segmented
              label="Workspace type"
              value={(values.type || "") as "" | "individual" | "team"}
              onChange={(v) => set({ type: v })}
              options={[
                { value: "", label: "All", count: o?.workspaces },
                { value: "individual", label: "Individual", count: o?.accounts.individualWorkspaces },
                { value: "team", label: "Team", count: o?.accounts.teamWorkspaces },
              ]}
            />
            <SearchBox value={values.q} onChange={(v) => set({ q: v })} placeholder="Name, ID or a member's email" />
            <Select value={values.plan} onChange={(e) => set({ plan: e.target.value })} aria-label="Plan">
              <option value="">Every plan</option>
              <option value="free">Free</option>
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
              <option value="agency">Agency</option>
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
            className="min-w-[47rem]"
            head={[
              "Workspace",
              { label: "Type", width: "15%" },
              { label: "Plan", width: "24%" },
              { label: "Members", width: "13%", align: "center" },
              { label: "Projects", width: "11%", align: "center" },
              { label: "Created", width: "16%" },
            ]}
            empty={!q.data.items.length}
          >
            {q.data.items.map((w) => (
              <tr key={w.id}>
                <Td>
                  <Link to={`/workspaces/${w.id}`} title={w.name} className="block truncate font-medium hover:underline">
                    {w.name}
                  </Link>
                  <div title={w.owner ?? undefined} className="truncate text-xs text-muted-foreground">Owner: {w.owner ?? "none"}</div>
                </Td>
                <Td>
                  <TypeBadge type={w.type} />
                </Td>
                <Td>
                  <div className="flex items-center gap-1">
                    <span className="font-medium">{titleCase(w.plan)}</span>
                    {w.plan !== "free" && (
                      <span className="text-xs text-muted-foreground">
                        {w.cycle} · {w.currency}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1 [&>span]:py-0">
                    {w.complimentary && <Badge tone="primary">Complimentary</Badge>}
                    {w.status === "past_due" && <Badge tone="danger">Past due</Badge>}
                    {w.status === "paused" && <Badge tone="warn">Paused</Badge>}
                    {w.status === "cancelling" && !w.complimentary && <Badge tone="warn">Cancelling</Badge>}
                  </div>
                </Td>
                <Td className="text-center tabular-nums">
                  {w.members}
                  {w.invited > 0 && <div className="text-xs text-muted-foreground">+ {w.invited} invited</div>}
                </Td>
                <Td className="text-center tabular-nums">{w.projects}</Td>
                <Td className="whitespace-nowrap">{date(w.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </ListCard>
    </>
  );
}
