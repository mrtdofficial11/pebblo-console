import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Button, ConfirmDialog, ErrorNote, ListCard, Loading, PageHeader, Pager, SearchBox, Select, Table, Td } from "../components/ui";
import { api, download, qs } from "../lib/api";
import { dateTime, titleCase } from "../lib/format";
import { pagerProps, useListParams } from "../lib/params";
import { useIsAdmin } from "../lib/session";
import type { Paged, WaitlistRow } from "../lib/types";

type WaitlistPage = Paged<WaitlistRow> & { sources: { source: string; count: number }[]; contactMessages: number };

export function WaitlistPage() {
  const { values, page, pageSize, set } = useListParams(["q", "source"] as const);
  const isAdmin = useIsAdmin();
  const [open, setOpen] = useState(false);
  const [newOnly, setNewOnly] = useState(true);
  const q = useQuery({
    queryKey: ["waitlist", values, page, pageSize],
    queryFn: () => api.get<WaitlistPage>(`/admin/waitlist${qs({ q: values.q, source: values.source, page, pageSize })}`),
    placeholderData: (prev) => prev,
  });
  return (
    <>
      <PageHeader
        title="Waitlist"
        sub={
          <>
            People who left their email before signing up.{" "}
            {q.data && (
              <>
                Messages from the contact form ({q.data.contactMessages}) are on the{" "}
                <Link to="/support" className="underline">
                  Support
                </Link>{" "}
                page.
              </>
            )}
          </>
        }
      />
      <ListCard
        toolbar={
          <>
            <SearchBox value={values.q} onChange={(v) => set({ q: v })} placeholder="Search by email" />
            <Select value={values.source} onChange={(e) => set({ source: e.target.value })} aria-label="Where they signed up">
              <option value="">Every source</option>
              {q.data?.sources.map((s) => (
                <option key={s.source} value={s.source}>
                  {titleCase(s.source)} ({s.count})
                </option>
              ))}
            </Select>
            {isAdmin && (
              <Button className="ml-auto" aria-label="Export waitlist" onClick={() => setOpen(true)}>
                <Download className="h-4 w-4" /> Export
              </Button>
            )}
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
          <Table className="min-w-[45rem]" head={["Email", { label: "Source", width: "10rem" }, { label: "Joined", width: "11rem" }, { label: "Account", width: "8rem" }]} empty={!q.data.items.length}>
            {q.data.items.map((w) => (
              <tr key={w.id}>
                <Td title={w.email} className="truncate font-medium">{w.email}</Td>
                <Td title={titleCase(w.source)} className="truncate">{titleCase(w.source)}</Td>
                <Td>{dateTime(w.createdAt)}</Td>
                <Td>{w.signedUp ? <Badge tone="ok">Signed up</Badge> : <Badge>Not yet</Badge>}</Td>
              </tr>
            ))}
          </Table>
        )}
      </ListCard>
      {isAdmin && (
        <ConfirmDialog
          title="Export waitlist"
          open={open}
          onClose={() => setOpen(false)}
          confirmLabel="Download CSV"
          onConfirm={() => download(`/admin/waitlist/export${qs({ source: values.source, notSignedUp: newOnly ? "true" : undefined })}`, "pebblo-waitlist.csv")}
        >
          <p className="text-sm">Source · {values.source ? titleCase(values.source) : "All sources"}</p>
          {values.q && <p className="text-sm text-muted-foreground">The email search only filters the table. The CSV includes all matching entries from the selected source.</p>}
          <fieldset className="space-y-2 text-sm">
            <legend className="font-medium">Include</legend>
            <label className="flex items-center gap-2"><input type="radio" name="audience" checked={newOnly} onChange={() => setNewOnly(true)} />People who haven’t signed up</label>
            <label className="flex items-center gap-2"><input type="radio" name="audience" checked={!newOnly} onChange={() => setNewOnly(false)} />Everyone</label>
          </fieldset>
          <p className="text-xs text-muted-foreground">Use this list for Pebblo invitations only. Respect each person’s preferences and remove anyone who asks.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
