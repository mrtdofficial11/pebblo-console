import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { actionLabel } from "../components/AuditList";
import { ErrorNote, ListCard, Loading, PageHeader, Pager, RowNote, Table, Td } from "../components/ui";
import { api, qs } from "../lib/api";
import { dateTime } from "../lib/format";
import { pagerProps, useListParams } from "../lib/params";
import type { AuditEntry, Paged } from "../lib/types";

const targetLink = (a: AuditEntry) => (a.targetType === "user" ? `/users/${a.targetId}` : a.targetType === "workspace" ? `/workspaces/${a.targetId}` : a.targetType === "site" ? `/sites?q=${a.targetId}` : null);

export function AuditPage() {
  const { page, pageSize, set } = useListParams([] as const);
  const q = useQuery({ queryKey: ["audit", page, pageSize], queryFn: () => api.get<Paged<AuditEntry>>(`/admin/audit${qs({ page, pageSize })}`), placeholderData: (prev) => prev });
  return (
    <>
      <PageHeader title="Audit log" sub="Every change made from this console: who, what, when and from where. It can't be edited or deleted here." />
      <ListCard footer={q.data && <Pager {...pagerProps(q.data, set)} />}>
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
              className="min-w-[49rem]"
              head={[
                { label: "When", width: "11rem" },
                { label: "Admin", width: "21%" },
                { label: "Action", width: "19%" },
                { label: "Target", width: "10.5rem" },
                "Details",
              ]}
              empty={!q.data.items.length}
            >
              {q.data.items.map((a) => {
                const to = targetLink(a);
                return (
                  <tr key={a.id}>
                    <Td className="whitespace-nowrap">{dateTime(a.at)}</Td>
                    <Td className="truncate" title={a.actorEmail}>
                      {a.actorEmail}
                      {a.ip && <div title={a.ip} className="truncate font-mono text-[11px] leading-4 text-muted-foreground">{a.ip}</div>}
                    </Td>
                    <Td>{actionLabel(a.action)}</Td>
                    <Td>
                      {to ? (
                        <Link to={to} className="font-mono text-xs underline">
                          {a.targetType}:{a.targetId.slice(0, 10)}
                        </Link>
                      ) : (
                        <span className="font-mono text-xs">
                          {a.targetType}:{a.targetId.slice(0, 10)}
                        </span>
                      )}
                    </Td>
                    <Td className="text-muted-foreground">
                      <RowNote text={Object.entries(a.detail)
                        .filter(([, v]) => v !== null && v !== undefined && v !== "")
                        .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
                        .join(" · ")} />
                    </Td>
                  </tr>
                );
              })}
            </Table>
          </>
        )}
      </ListCard>
    </>
  );
}
