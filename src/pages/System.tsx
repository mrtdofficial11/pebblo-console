import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, ErrorNote, KeyValue, Loading, PageHeader, Table, Td } from "../components/ui";
import { api } from "../lib/api";
import { ago, bytes, dateTime, titleCase } from "../lib/format";
import type { SystemInfo } from "../lib/types";

const uptime = (s: number) => (s < 3600 ? `${Math.round(s / 60)} min` : s < 172_800 ? `${Math.round(s / 3600)} h` : `${Math.round(s / 86_400)} days`);
const yes = (v: unknown) => (v === true ? <Badge tone="ok">On</Badge> : v === false ? <Badge>Off</Badge> : String(v));

export function SystemPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["system"], queryFn: () => api.get<SystemInfo>("/admin/system"), refetchInterval: 30_000 });
  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  const s = q.data;
  const p = s.providers;
  const retry = async (id: string) => {
    try {
      await api.post(`/admin/emails/${id}/retry`);
      toast.success("It will be sent on the next email run (within a minute).");
      await qc.invalidateQueries({ queryKey: ["system"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <>
      <PageHeader title="System" sub="Updates every 30 seconds." actions={<Button onClick={() => void q.refetch()}><RotateCw className="h-4 w-4" /> Refresh</Button>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Server">
          <KeyValue
            rows={[
              ["Release", s.release ?? "—"],
              ["Environment", s.environment],
              ["Node", s.node],
              ["Up for", uptime(s.uptimeSeconds)],
            ]}
          />
        </Card>
        <Card title="Settings in use">
          <KeyValue
            rows={[
              ["Payments", <>{titleCase(String(p.payments))}{p.razorpay ? (p.razorpayLive ? <> · <Badge tone="ok">Razorpay live</Badge></> : <> · <Badge tone="warn">Razorpay test</Badge></>) : null}</>],
              ["Stripe", yes(p.stripe)],
              ["GST", `${p.gstPercent}%`],
              ["Email", String(p.mail)],
              ["File storage", String(p.storage)],
              ["AI", String(p.ai)],
              ["Backups", String(p.backups)],
              ["Error reports (Sentry)", yes(p.sentry)],
            ]}
          />
        </Card>
      </div>

      <Card title="Alerts" className="mt-6">
        {!s.alerts.length ? (
          <p className="text-sm text-muted-foreground">No alerts have fired.</p>
        ) : (
          <Table head={["Alert", "State", "Since"]}>
            {s.alerts.map((a) => (
              <tr key={a.key}>
                <Td>
                  <span className="font-medium">{a.summary}</span>
                  <div className="font-mono text-xs text-muted-foreground">{a.key}</div>
                </Td>
                <Td>{a.firing ? <Badge tone="danger">Firing</Badge> : <Badge tone="ok">Resolved</Badge>}</Td>
                <Td>{dateTime(a.since)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title="Background jobs" className="mt-6" flush>
        <Table head={["Job", "Last success", "Failures in a row", "Last error"]} empty={!s.jobs.length}>
          {s.jobs.map((j) => (
            <tr key={j.name}>
              <Td className="font-mono text-xs">{j.name}</Td>
              <Td>{ago(j.lastSuccessAt)}</Td>
              <Td>{j.failures ? <Badge tone="danger">{j.failures}</Badge> : <Badge tone="ok">0</Badge>}</Td>
              <Td className="max-w-sm break-words text-xs text-muted-foreground">{j.lastError ?? "—"}</Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="Emails that did not send" className="mt-6" flush>
        <Table head={["Email", "Tries", "Error", ""]} empty={!s.emails.length}>
          {s.emails.map((e) => (
            <tr key={e.id}>
              <Td>
                {titleCase(e.kind)}
                <div className="text-xs text-muted-foreground">{dateTime(e.createdAt)}</div>
              </Td>
              <Td>{e.givenUp ? <Badge tone="danger">Gave up after {e.attempts}</Badge> : e.attempts}</Td>
              <Td className="max-w-sm break-words text-xs text-muted-foreground">{e.lastError ?? "—"}</Td>
              <Td className="text-right">
                <Button onClick={() => void retry(e.id)}>Send again</Button>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="Database backups" className="mt-6" flush>
        <Table head={["Started", "Status", "Size", "Error"]} empty={!s.backups.length}>
          {s.backups.map((b) => (
            <tr key={b.id}>
              <Td>{dateTime(b.startedAt)}</Td>
              <Td>{b.status === "ok" ? <Badge tone="ok">OK</Badge> : b.status === "failed" ? <Badge tone="danger">Failed</Badge> : <Badge>{titleCase(b.status)}</Badge>}</Td>
              <Td>{bytes(b.bytes)}</Td>
              <Td className="max-w-sm break-words text-xs text-muted-foreground">{b.error ?? "—"}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
