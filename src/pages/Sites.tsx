import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge, Button, ConfirmDialog, ErrorNote, ListCard, Loading, PageHeader, Pager, RowNote, SearchBox, Select, Table, Td } from "../components/ui";
import { api, qs } from "../lib/api";
import { date, dateTime } from "../lib/format";
import { pagerProps, useListParams } from "../lib/params";
import { useIsAdmin } from "../lib/session";
import type { Paged, SiteRow } from "../lib/types";

export function SitesPage() {
  const isAdmin = useIsAdmin();
  const { values, page, pageSize, set } = useListParams(["q", "filter"] as const);
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["sites", values, page, pageSize],
    queryFn: () => api.get<Paged<SiteRow>>(`/admin/sites${qs({ q: values.q, filter: values.filter, page, pageSize })}`),
    placeholderData: (prev) => prev,
  });
  const [target, setTarget] = useState<{ site: SiteRow; action: "down" | "restore" } | null>(null);
  const [notify, setNotify] = useState(true);
  const after = async (msg: string) => {
    toast.success(msg);
    await Promise.all([qc.invalidateQueries({ queryKey: ["sites"] }), qc.invalidateQueries({ queryKey: ["overview"] })]);
  };

  return (
    <>
      <PageHeader title="Published sites" sub={isAdmin ? "Owners can’t republish a site after you take it down until you restore it." : "Review published sites and their current status."} />
      <ListCard
        toolbar={
          <>
          <SearchBox value={values.q} onChange={(v) => set({ q: v })} placeholder="Search by name, address or ID" />
          <Select value={values.filter} onChange={(e) => set({ filter: e.target.value })} aria-label="Filter">
            <option value="">All published</option>
            <option value="taken_down">Taken down</option>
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
          <>
            <Table
              className="min-w-[42rem]"
              head={[
                "Site",
                { label: "Workspace", width: "23%" },
                { label: "Score", width: "11%", align: "center" },
                { label: "Updated", width: "7.5rem" },
                { label: isAdmin ? "Actions" : "Status", width: "10.5rem", align: "right" },
              ]}
              empty={!q.data.items.length}
            >
              {q.data.items.map((s) => (
                <tr key={s.id}>
                  <Td>
                    <span title={s.name} className="block truncate font-medium">{s.name}</span>
                    {s.liveUrl && (
                      <a href={s.liveUrl} title={s.liveUrl} target="_blank" rel="noreferrer noopener" className="block truncate text-xs text-primary hover:underline">
                        {s.liveUrl.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                  </Td>
                  <Td>
                    <Link to={`/workspaces/${s.workspaceId}`} title={s.workspace} className="block truncate hover:underline">
                      {s.workspace}
                    </Link>
                    {s.takenDown && (
                      <div className="text-danger">
                        <RowNote text={`Taken down ${dateTime(s.takenDown.at)}: ${s.takenDown.reason ?? "No reason given"}`} />
                      </div>
                    )}
                  </Td>
                  <Td className="text-center tabular-nums">{s.score ?? "—"}</Td>
                  <Td>{date(s.updatedAt)}</Td>
                  <Td className="text-right">
                    {!isAdmin ? (
                      s.takenDown ? <Badge tone="danger">Taken down</Badge> : <Badge tone="ok">Live</Badge>
                    ) : s.takenDown ? (
                      <div className="flex items-center justify-end gap-2">
                        <Badge tone="danger">Down</Badge>
                        <Button onClick={() => setTarget({ site: s, action: "restore" })}>Restore</Button>
                      </div>
                    ) : (
                      <Button className="text-danger hover:!bg-danger/5" onClick={() => setTarget({ site: s, action: "down" })}>
                        Take down
                      </Button>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          </>
        )}
      </ListCard>

      <ConfirmDialog
        open={target?.action === "down"}
        title={`Take down ${target?.site.name ?? ""}?`}
        body={`${target?.site.liveUrl ?? ""} stops loading straight away.`}
        confirmLabel="Take down"
        tone="danger"
        reason={{ label: "Reason", placeholder: "e.g. Phishing page copying a bank's sign-in" }}
        onClose={() => setTarget(null)}
        onConfirm={async (reason) => {
          await api.post(`/admin/sites/${target!.site.id}/take-down`, { reason, notify });
          await after("Site taken down");
        }}
      >
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="mt-1" />
          Email the workspace owners with the reason
        </label>
      </ConfirmDialog>
      <ConfirmDialog
        open={target?.action === "restore"}
        title={`Restore ${target?.site.name ?? ""}?`}
        body="The site goes live again at the same address."
        confirmLabel="Restore"
        onClose={() => setTarget(null)}
        onConfirm={async () => {
          await api.post(`/admin/sites/${target!.site.id}/restore`);
          await after("Site restored");
        }}
      />
    </>
  );
}
