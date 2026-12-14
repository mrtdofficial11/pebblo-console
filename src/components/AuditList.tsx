import { dateTime } from "../lib/format";
import type { AuditEntry } from "../lib/types";

const LABELS: Record<string, string> = {
  "user.suspend": "Suspended the account",
  "user.unsuspend": "Unsuspended the account",
  "user.sign_out": "Signed out everywhere",
  "user.verify_email": "Confirmed the email",
  "user.reset_2fa": "Reset two-factor sign-in",
  "workspace.grant": "Gave credits / AI fixes",
  "workspace.comp_plan": "Gave a complimentary plan",
  "workspace.end_comp_plan": "Ended the complimentary plan",
  "site.take_down": "Took down a site",
  "site.restore": "Restored a site",
  "email.retry": "Retried an email",
  "user.export_data": "Exported the person's data",
  "user.delete": "Deleted the account",
  "workspace.pause_ai": "Paused AI",
  "workspace.resume_ai": "Turned AI back on",
  "workspace.cancel_renewal": "Cancelled the plan's renewal",
  "workspace.undo_cancel": "Undid the cancellation",
  "workspace.change_plan": "Moved the plan down",
  "invoices.export": "Exported invoices (CSV)",
  "incident.create": "Posted an incident",
  "incident.update": "Updated an incident",
  "incident.resolve": "Resolved an incident",
  "incident.delete": "Deleted an incident",
  "announcement.send": "Sent an announcement",
};
export const actionLabel = (a: string) => LABELS[a] ?? a;

const detailText = (d: Record<string, unknown>) =>
  Object.entries(d)
    .filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length))
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");

export function AuditList({ items }: { items: AuditEntry[] }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">No admin actions yet.</p>;
  return (
    <ul className="space-y-3 text-sm">
      {items.map((a) => (
        <li key={a.id} className="border-l-2 border-primary/40 pl-3">
          <p>
            <span className="font-medium">{actionLabel(a.action)}</span> <span className="text-muted-foreground">by {a.actorEmail}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {dateTime(a.at)}
            {a.ip ? ` · ${a.ip}` : ""}
          </p>
          {detailText(a.detail) && <p className="mt-0.5 break-words text-xs">{detailText(a.detail)}</p>}
        </li>
      ))}
    </ul>
  );
}
