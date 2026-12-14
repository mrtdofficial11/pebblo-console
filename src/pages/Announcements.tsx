import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, ConfirmDialog, ErrorNote, Field, Input, Loading, PageHeader, Segmented, Select, Table, Td } from "../components/ui";
import { api, qs } from "../lib/api";
import { dateTime } from "../lib/format";
import type { Announcement, Audience } from "../lib/types";

const AUDIENCES: Record<Audience, string> = {
  all: "Everyone",
  paying: "Paying customers",
  free: "Free plan only",
  teams: "Team workspaces",
};
const blank = { kind: "news" as "news" | "service", audience: "all" as Audience, subject: "", body: "", buttonLabel: "", buttonUrl: "" };

export function AnnouncementsPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(blank);
  const [confirm, setConfirm] = useState(false);
  const [testing, setTesting] = useState(false);
  const list = useQuery({ queryKey: ["announcements"], queryFn: () => api.get<Announcement[]>("/admin/announcements") });
  const size = useQuery({
    queryKey: ["audience", form.audience, form.kind],
    queryFn: () => api.get<{ recipients: number }>(`/admin/announcements/audience${qs({ audience: form.audience, kind: form.kind })}`),
  });
  const payload = {
    kind: form.kind,
    audience: form.audience,
    subject: form.subject.trim(),
    body: form.body.trim(),
    ...(form.buttonLabel.trim() && form.buttonUrl.trim() ? { buttonLabel: form.buttonLabel.trim(), buttonUrl: form.buttonUrl.trim() } : {}),
  };
  const ready = payload.subject.length >= 3 && payload.body.length >= 10 && (!form.buttonUrl.trim() || form.buttonUrl.trim().startsWith("https://"));
  const recipients = size.data?.recipients ?? 0;

  return (
    <>
      <PageHeader
        title="Announcements"
        sub="Email many customers at once. Product news goes only to people who turned it on; service notices (outages, policy changes) go to everyone in the audience."
      />
      <div className="grid gap-6 xl:grid-cols-5">
        <Card title="New announcement" className="xl:col-span-3">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                label="Kind"
                value={form.kind}
                onChange={(kind) => setForm({ ...form, kind })}
                options={[
                  { value: "news", label: "Product news" },
                  { value: "service", label: "Service notice" },
                ]}
              />
              <Select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as Audience })} aria-label="Audience">
                {Object.entries(AUDIENCES).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
              <span className="text-sm text-muted-foreground">
                {size.error ? "Could not count recipients" : size.isPending ? (
                  "Counting…"
                ) : (
                  <>
                    <span className="font-medium text-foreground">{recipients.toLocaleString("en-IN")}</span> people
                  </>
                )}
                {!size.error && form.kind === "news" && " who want product news"}
              </span>
            </div>
            {form.kind === "service" && (
              <p className="rounded-input border border-warn/30 bg-warn/10 px-3 py-2 text-xs">
                Service notices ignore email settings. Use them only for things customers must know, never for marketing.
              </p>
            )}
            <Field label="Subject">
              {(id) => <Input id={id} value={form.subject} maxLength={150} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. New: import from Bolt and v0" />}
            </Field>
            <Field label="Message" hint="Plain text. Leave an empty line between paragraphs. It starts with “Hi <name>,”.">
              {(id) => (
                <textarea
                  id={id}
                  rows={8}
                  maxLength={10_000}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  className="w-full rounded-input border border-border bg-background px-3 py-2 text-sm"
                />
              )}
            </Field>
            <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
              <Field label="Button text (optional)">
                {(id) => <Input id={id} value={form.buttonLabel} maxLength={40} onChange={(e) => setForm({ ...form, buttonLabel: e.target.value })} placeholder="Try it" />}
              </Field>
              <Field label="Button link">{(id) => <Input id={id} value={form.buttonUrl} onChange={(e) => setForm({ ...form, buttonUrl: e.target.value })} placeholder="https://pebblo.dev/…" />}</Field>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button
                busy={testing}
                disabled={!ready}
                onClick={async () => {
                  setTesting(true);
                  try {
                    await api.post("/admin/announcements/test", payload);
                    toast.success("Test sent to your own email");
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : "The test did not send.");
                  } finally {
                    setTesting(false);
                  }
                }}
              >
                Send me a test
              </Button>
              <Button tone="primary" disabled={!ready || !recipients || size.isError} onClick={() => setConfirm(true)}>
                <Send className="h-4 w-4" /> Send to {recipients.toLocaleString("en-IN")} people
              </Button>
            </div>
          </div>
        </Card>
        <Card title="Preview" className="xl:col-span-2">
          <div className="rounded-input border border-border bg-page p-4 text-sm [overflow-wrap:anywhere]">
            <p className="text-xs text-muted-foreground">Subject</p>
            <p className="font-semibold">{form.subject || "…"}</p>
            <div className="mt-3 space-y-3 rounded-input bg-background p-4">
              <p className="font-semibold text-primary">Pebblo</p>
              <p>Hi Asha,</p>
              {(form.body || "Your message").split(/\n\s*\n/).map((p, i) => (
                <p key={i} className="whitespace-pre-line">
                  {p}
                </p>
              ))}
              {form.buttonLabel && form.buttonUrl && <span className="inline-block rounded-input bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">{form.buttonLabel}</span>}
              <p className="border-t border-border pt-3 text-xs text-muted-foreground">
                {form.kind === "news"
                  ? "You get product news because it is on in your notification settings. Change which emails you get"
                  : "This is a service notice that every Pebblo customer gets."}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Sent" className="mt-6" flush>
        {list.error ? (
          <div className="p-5">
            <ErrorNote error={list.error} />
          </div>
        ) : !list.data ? (
          <div className="px-5">
            <Loading />
          </div>
        ) : (
          <Table
            className="min-w-[44rem]"
            head={["Subject", { label: "Kind", width: "8rem" }, { label: "Audience", width: "10rem" }, { label: "Delivered", width: "10rem" }, { label: "Sent", width: "11rem" }]}
            empty={!list.data.length}
          >
            {list.data.map((a) => (
              <tr key={a.id}>
                <Td>
                  <span className="block truncate font-medium" title={a.subject}>
                    {a.subject}
                  </span>
                  <span className="text-xs text-muted-foreground">by {a.by}</span>
                </Td>
                <Td>{a.kind === "news" ? <Badge tone="primary">News</Badge> : <Badge tone="warn">Service</Badge>}</Td>
                <Td>{AUDIENCES[a.audience]}</Td>
                <Td className="tabular-nums">
                  {a.sent} / {a.recipients}
                  {a.failed > 0 && <span className="block text-xs text-danger">{a.failed} failed</span>}
                  {a.sent + a.failed < a.recipients && <span className="block text-xs text-muted-foreground">Sending…</span>}
                </Td>
                <Td>{dateTime(a.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <ConfirmDialog
        open={confirm}
        title={`Send to ${recipients.toLocaleString("en-IN")} people?`}
        body={`“${payload.subject}” goes to ${AUDIENCES[form.audience].toLowerCase()}${form.kind === "news" ? " who want product news" : ""}. Emails go out over the next few minutes. This cannot be called back.`}
        confirmLabel="Send now"
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          const r = await api.post<{ recipients: number }>("/admin/announcements", { ...payload, confirmRecipients: recipients });
          toast.success(`Sending to ${r.recipients} people`);
          setForm(blank);
          await Promise.all([qc.invalidateQueries({ queryKey: ["announcements"] }), qc.invalidateQueries({ queryKey: ["audience"] })]);
        }}
      />
    </>
  );
}
