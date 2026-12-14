import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Badge, ErrorNote, ListCard, Loading, PageHeader, Pager, SearchBox } from "../components/ui";
import { api, qs } from "../lib/api";
import { dateTime } from "../lib/format";
import { pagerProps, useListParams } from "../lib/params";
import type { Paged, Ticket } from "../lib/types";

export function SupportPage() {
  const { values, page, pageSize, set } = useListParams(["q"] as const);
  const q = useQuery({
    queryKey: ["support", values, page, pageSize],
    queryFn: () => api.get<Paged<Ticket>>(`/admin/support${qs({ q: values.q, page, pageSize })}`),
    placeholderData: (prev) => prev,
  });
  return (
    <>
      <PageHeader title="Support" sub="Messages sent from the Help page. Each one is also emailed to your support inbox; reply from there." />
      <ListCard
        toolbar={
          <>
          <SearchBox value={values.q} onChange={(v) => set({ q: v })} placeholder="Search by email, subject or reference" />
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
            {!q.data.items.length && <p className="py-12 text-center text-sm text-muted-foreground">No messages.</p>}
            <ul className="divide-y divide-border">
              {q.data.items.map((t) => (
                <li key={t.id} className="px-4 hover:bg-primary/5">
                  <details>
                    <summary className="grid cursor-pointer list-none grid-cols-[8rem_minmax(0,1fr)_11rem_9rem] items-center justify-items-start gap-x-3 text-sm">
                      <span title={t.reference} className="w-full truncate font-mono text-xs text-muted-foreground">{t.reference}</span>
                      <span title={t.subject} className="w-full truncate font-medium">{t.subject}</span>
                      {t.delivered ? <Badge tone="ok">In your inbox</Badge> : <Badge tone="warn">Not delivered{t.attempts ? ` (${t.attempts} tries)` : ""}</Badge>}
                      <span className="ml-auto text-xs text-muted-foreground">{dateTime(t.createdAt)}</span>
                    </summary>
                    <div className="space-y-2 break-words pb-4 text-sm">
                      <p className="font-medium">{t.subject}</p>
                      <p className="text-muted-foreground">
                        From {t.name} &lt;{t.email}&gt;
                        {t.userId && (
                          <>
                            {" · "}
                            <Link to={`/users/${t.userId}`} className="underline">
                              account
                            </Link>
                          </>
                        )}
                        {t.workspaceId && (
                          <>
                            {" · "}
                            <Link to={`/workspaces/${t.workspaceId}`} className="underline">
                              workspace
                            </Link>
                          </>
                        )}
                      </p>
                      <p className="whitespace-pre-wrap rounded-input bg-muted p-3">{t.message}</p>
                      {t.lastError && <p className="text-xs text-danger">Last error: {t.lastError}</p>}
                      <a href={`mailto:${t.email}?subject=${encodeURIComponent(`Re: ${t.subject} [${t.reference}]`)}`} className="inline-block text-sm font-medium text-primary underline">
                        Reply by email
                      </a>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </>
        )}
      </ListCard>
    </>
  );
}
