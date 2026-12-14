import { Download } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { download } from "../lib/api";
import { date, money, titleCase } from "../lib/format";
import type { Order } from "../lib/types";
import { Badge, RowNote, Table, Td } from "./ui";

const TONE = { paid: "ok", failed: "danger", created: "neutral", expired: "neutral" } as const;

export function OrdersTable({ orders, showWho = false }: { orders: Order[]; showWho?: boolean }) {
  return (
    <Table
      className={showWho ? "min-w-[50rem]" : undefined}
      head={[
        { label: "When", width: "7.5rem" },
        ...(showWho ? [{ label: "Workspace", width: "21%" }] : []),
        "Item",
        { label: "Total", width: "7rem", align: "right" },
        { label: "Status", width: "12%" },
        { label: "Provider", width: "16%" },
        { label: "Invoice", width: "5rem", align: "center" },
      ]}
      empty={!orders.length}
    >
      {orders.map((o) => (
        <tr key={o.id}>
          <Td className="whitespace-nowrap tabular-nums">
            {date(o.createdAt)}
            <div className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div>
          </Td>
          {showWho && (
            <Td>
              <Link to={`/workspaces/${o.workspaceId}`} title={o.workspace ?? o.workspaceId} className="block truncate font-medium hover:underline">
                {o.workspace ?? o.workspaceId}
              </Link>
              {o.email && <div title={o.email} className="truncate text-xs text-muted-foreground">{o.email}</div>}
            </Td>
          )}
          <Td>
            <span title={o.item} className="block truncate">{o.item}</span>
            {o.auto && <div className="whitespace-nowrap text-xs text-muted-foreground">Auto-renewal</div>}
          </Td>
          <Td className="text-right tabular-nums">
            {money(o.total, o.currency)}
            {o.tax > 0 && <div className="truncate text-xs text-muted-foreground">incl. {money(o.tax, o.currency)} GST</div>}
          </Td>
          <Td className="[&>span]:py-0">
            <Badge tone={TONE[o.status]}>{titleCase(o.status)}</Badge>
            {o.failureReason && <div className="text-muted-foreground"><RowNote text={o.failureReason} /></div>}
          </Td>
          <Td>
            {titleCase(o.provider)}
            {o.providerPaymentId && <div title={o.providerPaymentId} className="truncate font-mono text-[11px] leading-4 text-muted-foreground">{o.providerPaymentId}</div>}
          </Td>
          <Td className="text-center">
            {o.invoiceId && (
              <button
                className="rounded p-1 hover:bg-muted"
                aria-label="Download invoice"
                title="Download invoice"
                onClick={() => download(`/admin/invoices/${o.invoiceId}/pdf`, "invoice.pdf").catch((e: Error) => toast.error(e.message))}
              >
                <Download className="h-4 w-4" />
              </button>
            )}
          </Td>
        </tr>
      ))}
    </Table>
  );
}
