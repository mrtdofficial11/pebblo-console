import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { AuditList } from "../components/AuditList";
import { OrdersTable } from "../components/OrdersTable";
import { TypeBadge } from "../components/TypeBadge";
import { Badge, Button, Card, ConfirmDialog, ErrorNote, Field, Input, KeyValue, Loading, PageHeader, Table, Td } from "../components/ui";
import { api, download } from "../lib/api";
import { useIsAdmin } from "../lib/session";
import { ago, dateTime, titleCase } from "../lib/format";
import type { UserDetail } from "../lib/types";

type Action = "suspend" | "unsuspend" | "signout" | "verify" | "reset2fa" | "delete" | null;

export function UserPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["user", id], queryFn: () => api.get<UserDetail>(`/admin/users/${id}`) });
  const [action, setAction] = useState<Action>(null);
  const [withSites, setWithSites] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [exporting, setExporting] = useState(false);
  const isAdmin = useIsAdmin();
  const navigate = useNavigate();
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["user", id] }), qc.invalidateQueries({ queryKey: ["users"] }), qc.invalidateQueries({ queryKey: ["overview"] })]);

  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  const u = q.data;
  const run = async (fn: () => Promise<unknown>, done: string) => {
    await fn();
    toast.success(done);
    await refresh();
  };

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {u.name}
            <TypeBadge type={u.type} />
            {u.suspended && <Badge tone="danger">Suspended</Badge>}
            {!u.emailVerified && <Badge tone="warn">Email not confirmed</Badge>}
            {u.twoFactor && <Badge tone="ok">2FA on</Badge>}
          </span>
        }
        sub={u.email}
        actions={
          <>
            {isAdmin &&
              (u.suspended ? (
                <Button onClick={() => setAction("unsuspend")}>Unsuspend</Button>
              ) : (
                <Button tone="danger" onClick={() => setAction("suspend")}>
                  Suspend
                </Button>
              ))}
            <Button onClick={() => setAction("signout")}>Sign out everywhere</Button>
            {!u.emailVerified && <Button onClick={() => setAction("verify")}>Confirm email</Button>}
            {isAdmin && u.twoFactor && <Button onClick={() => setAction("reset2fa")}>Reset two-factor</Button>}
          </>
        }
      />

      {u.suspended && (
        <p className="mb-6 rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
          Suspended {dateTime(u.suspended.at)}: {u.suspended.reason}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Account">
          <KeyValue
            rows={[
              ["ID", <code className="text-xs">{u.id}</code>],
              ["Joined", dateTime(u.createdAt)],
              ["Sign-in", u.hasPassword ? "Password" : "Google or GitHub only"],
              ["Country", u.country ?? "—"],
              ["Currency", u.currency],
              ["Language", u.language],
              ["Time zone", u.timeZone],
              ["Wants to", u.onboarding?.goal ? titleCase(u.onboarding.goal) : "—"],
              ["Came from", u.onboarding?.tools?.join(", ") || "—"],
              ["Building", u.onboarding?.building || "—"],
            ]}
          />
        </Card>
        <Card title="Workspaces" flush>
          <Table head={["Workspace", "Type", "Role", "Plan"]} empty={!u.workspaces.length}>
            {u.workspaces.map((w) => (
              <tr key={w.id}>
                <Td>
                  <Link to={`/workspaces/${w.id}`} className="font-medium hover:underline">
                    {w.name}
                  </Link>
                </Td>
                <Td>
                  <TypeBadge type={w.type} />
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {w.members} active member{w.members === 1 ? "" : "s"}
                  </div>
                </Td>
                <Td>
                  {titleCase(w.role)}
                  {w.status === "invited" && <span className="text-muted-foreground"> (invited)</span>}
                </Td>
                <Td>
                  {titleCase(w.plan ?? "free")}
                  {w.planStatus && w.planStatus !== "active" && <span className="text-muted-foreground"> · {titleCase(w.planStatus)}</span>}
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title={`Signed-in devices (${u.sessions.length})`} flush>
          <Table head={["Device", "IP", "Last active"]} empty={!u.sessions.length}>
            {u.sessions.map((s) => (
              <tr key={s.id}>
                <Td>{s.device}</Td>
                <Td className="font-mono text-xs">{s.ip ?? "—"}</Td>
                <Td>{ago(s.lastActive)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
        <Card title="Recent sign-ins" flush>
          <Table head={["When", "Device", "IP", "Result"]} empty={!u.logins.length}>
            {u.logins.map((l, i) => (
              <tr key={i}>
                <Td>{dateTime(l.at)}</Td>
                <Td>{l.device}</Td>
                <Td className="font-mono text-xs">{l.ip ?? "—"}</Td>
                <Td>{l.result === "success" ? <Badge tone="ok">OK</Badge> : <Badge tone="danger">Failed</Badge>}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>

      {isAdmin && (
        <Card title="Payments" className="mt-6" flush>
          <OrdersTable orders={u.orders} />
        </Card>
      )}
      <Card title="Admin actions on this account" className="mt-6">
        <AuditList items={u.audit} />
      </Card>

      <ConfirmDialog
        open={action === "suspend"}
        title={`Suspend ${u.email}?`}
        body="They are signed out everywhere and cannot sign in. They get an email with your reason."
        confirmLabel="Suspend"
        tone="danger"
        reason={{ label: "Reason (sent to them)", placeholder: "e.g. Published phishing pages" }}
        onClose={() => setAction(null)}
        onConfirm={(reason) => run(() => api.post(`/admin/users/${id}/suspend`, { reason, sites: withSites }), "Account suspended")}
      >
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={withSites} onChange={(e) => setWithSites(e.target.checked)} className="mt-1" />
          Also take down every published site in the workspaces they own
        </label>
      </ConfirmDialog>
      <ConfirmDialog
        open={action === "unsuspend"}
        title={`Unsuspend ${u.email}?`}
        body="They can sign in again. Sites that were taken down stay down until you restore them."
        confirmLabel="Unsuspend"
        onClose={() => setAction(null)}
        onConfirm={() => run(() => api.post(`/admin/users/${id}/unsuspend`), "Account unsuspended")}
      />
      <ConfirmDialog
        open={action === "signout"}
        title="Sign out on every device?"
        body="Every session for this account ends now. Use this if their account may be in someone else's hands."
        confirmLabel="Sign out everywhere"
        onClose={() => setAction(null)}
        onConfirm={() => run(() => api.post(`/admin/users/${id}/sign-out`), "Signed out everywhere")}
      />
      <ConfirmDialog
        open={action === "verify"}
        title="Confirm this email by hand?"
        body="Only do this if you are sure the person owns this address (for example, they wrote to you from it)."
        confirmLabel="Confirm email"
        onClose={() => setAction(null)}
        onConfirm={() => run(() => api.post(`/admin/users/${id}/verify-email`), "Email confirmed")}
      />
      <ConfirmDialog
        open={action === "reset2fa"}
        title="Reset two-factor sign-in?"
        body="This turns off two-factor sign-in, removes their recovery codes and signs them out. Check who they are first: someone who takes over the email could ask for this."
        confirmLabel="Reset two-factor"
        tone="danger"
        reason={{ label: "How you checked who they are", placeholder: "e.g. Replied from the account email and confirmed their last invoice number" }}
        onClose={() => setAction(null)}
        onConfirm={(reason) => run(() => api.post(`/admin/users/${id}/reset-two-factor`, { reason }), "Two-factor sign-in reset")}
      />
      {isAdmin && (
        <Card title="Data requests (DPDP)" className="mt-6">
          <p className="text-sm text-muted-foreground">
            When someone asks for a copy of their data or to be forgotten. Their invoices are kept for the years GST law requires, with the name and address they were billed to.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              busy={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  await download(`/admin/users/${u.id}/export`, "pebblo-export.zip");
                  toast.success("Export downloaded. Send it to them from your support inbox.");
                  await refresh();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "The export did not work.");
                } finally {
                  setExporting(false);
                }
              }}
            >
              Download their data (ZIP)
            </Button>
            <Button
              tone="danger"
              onClick={() => {
                setConfirmEmail("");
                setAction("delete");
              }}
            >
              Delete account and data
            </Button>
          </div>
        </Card>
      )}
      <ConfirmDialog
        open={action === "delete"}
        title={`Delete ${u.name}'s account?`}
        body="This deletes the account, every workspace they own (projects, sites, Launch Checks) and their files. It cannot be undone. Workspaces they only belong to lose them as a member."
        confirmLabel="Delete for good"
        tone="danger"
        reason={{ label: "Reason", placeholder: "e.g. Deletion request by email on 14 Dec (ticket PB-4012)" }}
        onClose={() => setAction(null)}
        onConfirm={async (reason) => {
          await api.post(`/admin/users/${u.id}/delete`, { confirmEmail, reason });
          toast.success("Account deleted");
          await qc.invalidateQueries({ queryKey: ["users"] });
          navigate("/users");
        }}
      >
        <Field label={`Type ${u.email} to confirm`}>{(fid) => <Input id={fid} value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} autoComplete="off" />}</Field>
      </ConfirmDialog>
    </>
  );
}
