import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, ConfirmDialog, ErrorNote, Field, Input, Loading, PageHeader } from "../components/ui";
import { api } from "../lib/api";
import { dateTime, titleCase } from "../lib/format";
import type { Health, Incident, PublicStatus } from "../lib/types";

const COMPONENTS = [
  ["app", "Dashboard and API"],
  ["builder", "AI builder"],
  ["checks", "Launch Check"],
  ["sites", "Published apps"],
  ["email", "Email"],
  ["billing", "Billing"],
] as const;
const STATES = ["investigating", "identified", "monitoring", "resolved"] as const;
const HEALTH: Record<Health, "ok" | "warn" | "danger"> = { up: "ok", degraded: "warn", down: "danger" };
const IMPACT = { minor: "warn", major: "danger", critical: "danger" } as const;

function NewIncident({ onDone }: { onDone: () => Promise<unknown> }) {
  const [title, setTitle] = useState("");
  const [impact, setImpact] = useState<"minor" | "major" | "critical">("minor");
  const [parts, setParts] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await api.post("/status/incidents", { title, impact, status: "investigating", components: parts, message });
          setTitle("");
          setParts([]);
          setMessage("");
          toast.success("Posted on the status page");
          await onDone();
        } catch (err) {
          setError(err);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Title">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Published apps loading slowly" required minLength={3} maxLength={140} />}</Field>
      <div className="flex flex-wrap gap-6">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Impact</legend>
          <div className="flex gap-3 text-sm">
            {(["minor", "major", "critical"] as const).map((i) => (
              <label key={i} className="flex items-center gap-1.5">
                <input type="radio" name="impact" checked={impact === i} onChange={() => setImpact(i)} /> {titleCase(i)}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Affected</legend>
          <div className="flex flex-wrap gap-3 text-sm">
            {COMPONENTS.map(([id, name]) => (
              <label key={id} className="flex items-center gap-1.5">
                <input type="checkbox" checked={parts.includes(id)} onChange={(e) => setParts(e.target.checked ? [...parts, id] : parts.filter((p) => p !== id))} /> {name}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <Field label="What people should know">
        {(id) => <textarea id={id} value={message} onChange={(e) => setMessage(e.target.value)} rows={3} required className="w-full rounded-input border border-border bg-background px-3 py-2 text-sm" placeholder="We're looking into reports of …" />}
      </Field>
      {error != null && <ErrorNote error={error} />}
      <Button type="submit" tone="primary" busy={busy} disabled={!parts.length}>
        Post incident
      </Button>
    </form>
  );
}

function IncidentCard({ i, onDone }: { i: Incident; onDone: () => Promise<unknown> }) {
  const [state, setState] = useState<(typeof STATES)[number]>(i.status === "resolved" ? "resolved" : "monitoring");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);
  return (
    <div className="rounded-input border border-border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{i.title}</span>
        <Badge tone={IMPACT[i.impact]}>{titleCase(i.impact)}</Badge>
        <Badge tone={i.status === "resolved" ? "ok" : "info"}>{titleCase(i.status)}</Badge>
        <span className="ml-auto text-xs text-muted-foreground">{dateTime(i.createdAt)}</span>
      </div>
      <ul className="mt-3 space-y-2 border-l-2 border-border pl-3 text-sm">
        {i.updates.map((u) => (
          <li key={u.id}>
            <span className="font-medium">{titleCase(u.status)}</span> <span className="text-xs text-muted-foreground">{dateTime(u.createdAt)}</span>
            <p className="whitespace-pre-wrap">{u.body}</p>
          </li>
        ))}
      </ul>
      {!i.resolvedAt && (
        <form
          className="mt-4 flex flex-wrap items-start gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await api.post(`/status/incidents/${i.id}/updates`, { status: state, message });
              setMessage("");
              toast.success(state === "resolved" ? "Marked resolved" : "Update posted");
              await onDone();
            } catch (err) {
              toast.error((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <select value={state} onChange={(e) => setState(e.target.value as typeof state)} className="h-9 rounded-input border border-border bg-background px-2 text-sm" aria-label="New state">
            {STATES.map((s) => (
              <option key={s} value={s}>
                {titleCase(s)}
              </option>
            ))}
          </select>
          <Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Update for customers" required className="min-w-[16rem] flex-1" aria-label="Update" />
          <Button type="submit" busy={busy}>
            Post update
          </Button>
        </form>
      )}
      <button className="mt-3 text-xs text-muted-foreground underline" onClick={() => setDel(true)}>
        Delete (only for mistakes)
      </button>
      <ConfirmDialog
        open={del}
        title="Delete this incident?"
        body="It disappears from the status page and its history. Resolve real incidents instead of deleting them."
        confirmLabel="Delete"
        tone="danger"
        onClose={() => setDel(false)}
        onConfirm={async () => {
          await api.del(`/status/incidents/${i.id}`);
          toast.success("Deleted");
          await onDone();
        }}
      />
    </div>
  );
}

export function StatusPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["status"], queryFn: () => api.get<PublicStatus>("/status"), refetchInterval: 30_000 });
  // The API caches /status for 30 seconds, so re-read a moment after a change.
  const done = async () => {
    await qc.invalidateQueries({ queryKey: ["status"] });
    setTimeout(() => void qc.invalidateQueries({ queryKey: ["status"] }), 1500);
  };
  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  const s = q.data;
  return (
    <>
      <PageHeader title="Status page" sub="What customers see on the public status page. Post an incident when something is broken for them." />
      <Card title="Right now">
        <div className="flex flex-wrap gap-2">
          {s.components.map((c) => (
            <span key={c.id} className="flex items-center gap-2 rounded-input border border-border px-3 py-1.5 text-sm">
              {c.name} <Badge tone={HEALTH[c.status]}>{titleCase(c.status)}</Badge>
              {c.uptime !== null && <span className="text-xs text-muted-foreground">{(c.uptime * 100).toFixed(2)}%</span>}
            </span>
          ))}
        </div>
      </Card>
      <Card title="Open incidents" className="mt-6">
        <div className="space-y-4">
          {!s.active.length && <p className="text-sm text-muted-foreground">None.</p>}
          {s.active.map((i) => (
            <IncidentCard key={i.id} i={i} onDone={done} />
          ))}
        </div>
      </Card>
      <Card title="Post an incident" className="mt-6">
        <NewIncident onDone={done} />
      </Card>
      <Card title="Past incidents" className="mt-6">
        <div className="space-y-4">
          {!s.past.length && <p className="text-sm text-muted-foreground">None.</p>}
          {s.past.slice(0, 10).map((i) => (
            <IncidentCard key={i.id} i={i} onDone={done} />
          ))}
        </div>
      </Card>
    </>
  );
}
