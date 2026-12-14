import { useQuery } from "@tanstack/react-query";
import { FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { OrdersTable } from "../components/OrdersTable";
import { Button, ConfirmDialog, ErrorNote, Field, Input, ListCard, Loading, PageHeader, Pager, SearchBox, Select } from "../components/ui";
import { api, download, qs } from "../lib/api";
import { money, plural } from "../lib/format";
import { pagerProps, useListParams } from "../lib/params";
import type { Order, Paged } from "../lib/types";

export function PaymentsPage() {
  const { values, page, pageSize, set } = useListParams(["q", "status"] as const);
  const q = useQuery({
    queryKey: ["orders", values, page, pageSize],
    queryFn: () => api.get<Paged<Order>>(`/admin/orders${qs({ q: values.q, status: values.status, page, pageSize })}`),
    placeholderData: (prev) => prev,
  });
  return (
    <>
      <PageHeader title="Payments & GST" sub="View checkouts and renewals. For refund requests, offer credits or a complimentary plan." />
      <ListCard
        toolbar={
          <>
            <SearchBox value={values.q} onChange={(v) => set({ q: v })} placeholder="Search by email, order or payment ID" />
            <Select value={values.status} onChange={(e) => set({ status: e.target.value })} aria-label="Status">
              <option value="">Every status</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="created">Started, not paid</option>
              <option value="expired">Expired</option>
            </Select>
            <GstExport />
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
          <OrdersTable orders={q.data.items} showWho />
        )}
      </ListCard>
    </>
  );
}

const day = (d: Date) => d.toISOString().slice(0, 10);
/** Last month, the usual range for a GSTR-1 filing. */
function lastMonth() {
  const now = new Date(Date.now() + 330 * 60_000); // India time
  return { from: day(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))), to: day(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0))) };
}

/** Invoices for a date range as a CSV, for GST returns and the accountant. Dates are inclusive, in India time. */
function GstExport() {
  const [range, setRange] = useState(lastMonth);
  const [open, setOpen] = useState(false);
  // From midnight IST on the first day to midnight IST after the last day.
  const valid = range.from.length === 10 && range.to.length === 10 && range.to >= range.from;
  const params = valid
    ? qs({ from: `${range.from}T00:00:00+05:30`, to: new Date(Date.parse(`${range.to}T00:00:00+05:30`) + 86_400_000).toISOString() })
    : "";
  const sum = useQuery({
    queryKey: ["invoice-summary", range],
    queryFn: () => api.get<{ count: number; totals: Record<"INR" | "USD", [number, number, number]> }>(`/admin/invoices/summary${params}`),
    enabled: open && valid,
  });
  const t = sum.data?.totals;
  return (
    <>
      <Button className="ml-auto" aria-label="Export GST invoices" onClick={() => setOpen(true)}>
        <FileSpreadsheet className="h-4 w-4" /> <span className="hidden sm:inline">Export invoices</span><span className="sm:hidden">GST</span>
      </Button>
      <ConfirmDialog
        title="Export GST invoices"
        open={open}
        onClose={() => setOpen(false)}
        confirmLabel="Download CSV"
        disabled={!valid || !sum.data?.count || sum.isError || sum.isFetching}
        onConfirm={() => download(`/admin/invoices/export${params}`, `pebblo-invoices-${range.from}-to-${range.to}.csv`)}
      >
        <div className="grid gap-3 min-[400px]:grid-cols-2">
          <Field label="From">{(id) => <Input id={id} type="date" required value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />}</Field>
          <Field label="To (inclusive)">{(id) => <Input id={id} type="date" required value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />}</Field>
        </div>
        <div role="status" className="rounded-input bg-page p-3 text-sm">
          {!range.from || !range.to ? "Choose both dates." : !valid ? "The end date must be on or after the start date." :
            sum.isPending ? "Counting invoices…" : sum.error ? "Could not count invoices. Try again." : t && (
              <>
                <p className="font-semibold">{plural(sum.data.count, "invoice")} in this period</p>
                <dl className="mt-2 grid grid-cols-[1fr_auto] gap-1 tabular-nums">
                  <dt>Taxable value</dt><dd className="text-right">{money(t.INR[0], "INR")}</dd>
                  <dt>GST</dt><dd className="text-right">{money(t.INR[1], "INR")}</dd>
                  <dt>Total paid</dt><dd className="text-right font-medium">{money(t.INR[2], "INR")}</dd>
                  {!!t.USD[2] && <><dt>Export of services (no GST)</dt><dd className="text-right">{money(t.USD[2], "USD")}</dd></>}
                </dl>
              </>
            )}
        </div>
        <p className="text-xs text-muted-foreground">Dates use India time. The CSV includes invoice numbers, dates, customer details, GSTIN, state, taxable value, GST and totals.</p>
      </ConfirmDialog>
    </>
  );
}
