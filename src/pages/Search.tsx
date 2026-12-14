import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { OrdersTable } from "../components/OrdersTable";
import { TypeBadge } from "../components/TypeBadge";
import { Badge, Card, ErrorNote, Loading, PageHeader, Table, Td } from "../components/ui";
import { api, qs } from "../lib/api";
import { ago, date, titleCase } from "../lib/format";
import { useIsAdmin } from "../lib/session";
import type { Order, Paged, SiteRow, UserRow, WorkspaceRow } from "../lib/types";

const SIZE = 10;

function Section<T>({ title, more, data, error, children }: { title: string; more: string; data: Paged<T> | undefined; error: unknown; children: (d: Paged<T>) => React.ReactNode }) {
  return (
    <Card
      flush
      className="mt-6"
      title={
        <>
          {title} {data && <span className="font-normal text-muted-foreground">({data.total.toLocaleString("en-IN")})</span>}
        </>
      }
      actions={
        data && data.total > SIZE ? (
          <Link to={more} className="text-sm text-primary hover:underline">
            See all {data.total.toLocaleString("en-IN")}
          </Link>
        ) : undefined
      }
    >
      {error ? (
        <div className="p-5">
          <ErrorNote error={error} />
        </div>
      ) : !data ? (
        <div className="px-5">
          <Loading />
        </div>
      ) : (
        children(data)
      )}
    </Card>
  );
}

/** One search across people, workspaces, published sites and payments (from the box in the top bar). */
export function SearchPage() {
  const [sp] = useSearchParams();
  const isAdmin = useIsAdmin();
  const q = sp.get("q")?.trim() ?? "";
  const params = qs({ q, pageSize: SIZE });
  const users = useQuery({ queryKey: ["search-users", q], queryFn: () => api.get<Paged<UserRow>>(`/admin/users${params}`), enabled: !!q });
  const workspaces = useQuery({ queryKey: ["search-workspaces", q], queryFn: () => api.get<Paged<WorkspaceRow>>(`/admin/workspaces${params}`), enabled: !!q });
  const sites = useQuery({ queryKey: ["search-sites", q], queryFn: () => api.get<Paged<SiteRow>>(`/admin/sites${params}`), enabled: !!q });
  const orders = useQuery({ queryKey: ["search-orders", q], queryFn: () => api.get<Paged<Order>>(`/admin/orders${params}`), enabled: isAdmin && !!q });
  const enc = encodeURIComponent(q);

  if (!q) return <PageHeader title="Search" sub="Enter a name, email, workspace or site address in the search box." />;
  return (
    <>
      <PageHeader title={<span>Results for “{q}”</span>} sub={isAdmin ? "People, workspaces, published sites and payments." : "People, workspaces and published sites."} />
      <Section title="People" more={`/users?q=${enc}`} data={users.data} error={users.error}>
        {(d) => (
          <Table head={["Person", "Type", "Status", "Joined", "Last active"]} empty={!d.items.length}>
            {d.items.map((u) => (
              <tr key={u.id} className="hover:bg-page">
                <Td>
                  <Link to={`/users/${u.id}`} className="font-medium hover:underline">
                    {u.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">{u.email}</div>
                </Td>
                <Td>
                  <TypeBadge type={u.type} />
                </Td>
                <Td>{u.suspended ? <Badge tone="danger">Suspended</Badge> : !u.emailVerified ? <Badge tone="warn">Unconfirmed</Badge> : <Badge>Active</Badge>}</Td>
                <Td>{date(u.createdAt)}</Td>
                <Td>{ago(u.lastActive)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
      <Section title="Workspaces" more={`/workspaces?q=${enc}`} data={workspaces.data} error={workspaces.error}>
        {(d) => (
          <Table head={["Workspace", "Type", "Plan", "Members", "Created"]} empty={!d.items.length}>
            {d.items.map((w) => (
              <tr key={w.id} className="hover:bg-page">
                <Td>
                  <Link to={`/workspaces/${w.id}`} className="font-medium hover:underline">
                    {w.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">Owner: {w.owner ?? "none"}</div>
                </Td>
                <Td>
                  <TypeBadge type={w.type} />
                </Td>
                <Td>
                  {titleCase(w.plan)}
                  {w.complimentary && <span className="text-xs text-muted-foreground"> · complimentary</span>}
                </Td>
                <Td className="tabular-nums">{w.members}</Td>
                <Td>{date(w.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
      <Section title="Published sites" more={`/sites?q=${enc}`} data={sites.data} error={sites.error}>
        {(d) => (
          <Table head={["Site", "Workspace", "State"]} empty={!d.items.length}>
            {d.items.map((s) => (
              <tr key={s.id} className="hover:bg-page">
                <Td>
                  <span className="font-medium">{s.name}</span>
                  {s.liveUrl && <div className="text-xs text-muted-foreground">{s.liveUrl.replace(/^https?:\/\//, "")}</div>}
                </Td>
                <Td>
                  <Link to={`/workspaces/${s.workspaceId}`} className="hover:underline">
                    {s.workspace}
                  </Link>
                </Td>
                <Td>{s.takenDown ? <Badge tone="danger">Taken down</Badge> : <Badge tone="ok">Live</Badge>}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
      {isAdmin && (
        <Section title="Payments" more={`/payments?q=${enc}`} data={orders.data} error={orders.error}>
          {(d) => <OrdersTable orders={d.items} showWho />}
        </Section>
      )}
    </>
  );
}
