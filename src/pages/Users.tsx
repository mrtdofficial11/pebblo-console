import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { TypeBadge } from "../components/TypeBadge";
import { Badge, ErrorNote, ListCard, Loading, PageHeader, Pager, SearchBox, Segmented, Select, Table, Td } from "../components/ui";
import { api, qs } from "../lib/api";
import { ago, date } from "../lib/format";
import { useOverview } from "../lib/overview";
import { pagerProps, useListParams } from "../lib/params";
import type { Paged, UserRow } from "../lib/types";

export function UsersPage() {
  const { values, page, pageSize, set } = useListParams(["q", "filter", "type"] as const);
  const o = useOverview().data;
  const q = useQuery({
    queryKey: ["users", values, page, pageSize],
    queryFn: () => api.get<Paged<UserRow>>(`/admin/users${qs({ q: values.q, filter: values.filter, type: values.type, page, pageSize })}`),
    placeholderData: (prev) => prev,
  });
  return (
    <>
      <PageHeader title="Users" sub="Team members share a workspace. Individuals work alone." />
      <ListCard
        toolbar={
          <>
            <Segmented
              label="Account type"
              value={(values.type || "") as "" | "individual" | "team"}
              onChange={(v) => set({ type: v })}
              options={[
                { value: "", label: "All", count: o?.users.total },
                { value: "individual", label: "Individual", count: o?.accounts.individuals },
                { value: "team", label: "Team", count: o?.accounts.peopleInTeams },
              ]}
            />
            <SearchBox value={values.q} onChange={(v) => set({ q: v })} placeholder="Search by email, name or ID" />
            <Select value={values.filter} onChange={(e) => set({ filter: e.target.value })} aria-label="Status">
              <option value="">Any status</option>
              <option value="suspended">Suspended</option>
              <option value="unverified">Email not confirmed</option>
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
              "Person",
              { label: "Type", width: "13%" },
              { label: "Status", width: "13.5%" },
              { label: "Workspaces", width: "12%", align: "center" },
              { label: "Country", width: "12%" },
              { label: "Joined", width: "13%" },
              { label: "Last active", width: "13%" },
            ]}
            empty={!q.data.items.length}
          >
            {q.data.items.map((u) => (
              <tr key={u.id}>
                <Td>
                  <div className="flex items-center gap-2.5">
                    <span aria-hidden className="person-initials grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {u.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Link to={`/users/${u.id}`} title={u.name} className="truncate font-medium hover:underline">
                          {u.name}
                        </Link>
                        {u.twoFactor && <span className="text-xs font-medium text-info" title="Two-factor sign-in enabled">2FA</span>}
                      </div>
                      <div title={u.email} className="truncate text-xs text-muted-foreground">{u.email}</div>
                    </div>
                  </div>
                </Td>
                <Td>
                  <TypeBadge type={u.type} />
                </Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-x-1 [&>span:not(:only-child)]:py-0">
                    {u.suspended && <Badge tone="danger">Suspended</Badge>}
                    {!u.emailVerified && <Badge tone="warn">Unconfirmed</Badge>}
                    {!u.suspended && u.emailVerified && <Badge tone="ok">Active</Badge>}
                  </div>
                </Td>
                <Td className="text-center tabular-nums">{u.workspaceCount ?? "—"}</Td>
                <Td title={u.country ?? undefined} className="truncate">{u.country ?? "—"}</Td>
                <Td className="whitespace-nowrap">{date(u.createdAt)}</Td>
                <Td className="whitespace-nowrap">{ago(u.lastActive)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </ListCard>
    </>
  );
}
