import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Button, ErrorNote, Field, Input } from "../components/ui";
import { api } from "../lib/api";

/** Signs in with the normal Pebblo account (and its two-factor code). Only ADMIN_EMAILS get past /admin/me. */
export function LoginPage({ note }: { note?: string | undefined }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const done = () => qc.invalidateQueries({ queryKey: ["me"] });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (challenge) {
        await api.post("/auth/login/two-factor", { challenge, code });
        await done();
      } else {
        const res = await api.post<{ twoFactor?: { challenge: string } }>("/auth/login", { email, password });
        if (res.twoFactor) setChallenge(res.twoFactor.challenge);
        else await done();
      }
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-primary/5 to-page px-4 py-8">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-card border border-border bg-surface p-6 shadow-lg shadow-primary/5 sm:p-8">
        <div className="space-y-2">
          <img src="/favicon.svg" alt="" className="mb-4 h-10 w-10" />
          <h1 className="text-xl font-semibold">{challenge ? "Verify your sign-in" : "Sign in to Pebblo Admin"}</h1>
          <p className="text-sm text-muted-foreground">{challenge ? email : "Use your Pebblo administrator or support account."}</p>
        </div>
        {note && <p className="rounded-input bg-warn/10 px-3 py-2 text-sm text-warn">{note}</p>}
        {challenge ? (
          <Field label="Two-factor code" hint="From your authenticator app, or a recovery code.">
            {(id) => <Input id={id} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" inputMode="numeric" autoFocus required />}
          </Field>
        ) : (
          <>
            <Field label="Email">{(id) => <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />}</Field>
            <Field label="Password">
              {(id) => (
                <div className="relative">
                  <Input id={id} type={visible ? "text" : "password"} className="pr-10" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                  <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-input text-muted-foreground hover:text-primary">
                    {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              )}
            </Field>
          </>
        )}
        {error != null && <ErrorNote error={error} />}
        <Button type="submit" tone="primary" busy={busy} className="w-full">
          {challenge ? "Verify" : "Sign in"}
        </Button>
        {challenge && (
          <button type="button" disabled={busy} className="w-full text-sm text-primary hover:underline" onClick={() => {
            setChallenge(null);
            setCode("");
            setPassword("");
            setVisible(false);
            setError(null);
          }}>Use another account</button>
        )}
        <p className="text-center text-xs text-muted-foreground">Admin changes are recorded in the audit log.</p>
      </form>
    </div>
  );
}
