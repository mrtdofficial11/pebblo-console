import { clsx } from "clsx";
import { ChevronLeft, ChevronRight, Inbox, Loader2, Search, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { PAGE_SIZES } from "../lib/params";

export const cx = clsx;

type Tone = "primary" | "neutral" | "danger" | "ghost";
export function Button({ tone = "neutral", busy, className, children, disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; busy?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      className={cx(
        "inline-flex h-9 items-center justify-center gap-2 rounded-input px-3.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        tone === "primary" && "bg-primary text-primary-foreground hover:bg-primary/90",
        tone === "neutral" && "border border-border bg-background hover:bg-muted",
        tone === "danger" && "bg-danger text-white hover:bg-danger/90",
        tone === "ghost" && "hover:bg-muted",
        className,
      )}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cx("h-9 w-full rounded-input border border-border bg-background px-3 text-sm placeholder:text-muted-foreground", className)} />;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** `flush` drops the inner padding, for a table that should run edge to edge. */
export function Card({ title, actions, children, className, flush }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cx("min-w-0 overflow-hidden rounded-card border border-border bg-surface shadow-sm", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={flush ? undefined : "p-5"}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, tone, icon: Icon }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "ok" | "warn" | "danger"; icon?: LucideIcon }) {
  return (
    <div className="min-w-0 rounded-card border border-border bg-surface p-3 shadow-sm [overflow-wrap:anywhere] sm:p-4">
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
        {Icon && <Icon aria-hidden className="hidden h-4 w-4 shrink-0 text-primary sm:block" />}
        {label}
      </p>
      <p className={cx("mt-1 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl", tone === "ok" && "text-ok", tone === "warn" && "text-warn", tone === "danger" && "text-danger")}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

const BADGE = {
  neutral: "bg-muted text-muted-foreground",
  ok: "bg-emerald-50 text-emerald-800",
  warn: "bg-amber-50 text-amber-800",
  danger: "bg-red-50 text-red-700",
  info: "bg-blue-50 text-blue-700",
  primary: "bg-primary/15 text-primary",
};
export function Badge({ tone = "neutral", children }: { tone?: keyof typeof BADGE; children: ReactNode }) {
  return <span className={cx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", BADGE[tone])}>{children}</span>;
}

type Column = string | { label: string; width?: string; align?: "center" | "right" };

export function Table({ head, children, empty, className }: { head: Column[]; children: ReactNode; empty?: boolean; className?: string }) {
  return (
    <div className="table-wrap overflow-x-auto">
      <table className={cx("w-full text-left text-sm", className)}>
        <thead className="bg-page">
          <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
            {head.map((column, i) => {
              const { label, width, align } = typeof column === "string" ? { label: column } : column;
              return (
                <th key={i} scope="col" style={{ width, textAlign: align }} className="whitespace-nowrap px-4 py-2.5 font-semibold first:pl-5 last:pr-5">
                  {label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
      {empty && (
        <div role="status" className="flex flex-col items-center gap-2 px-5 py-10 text-sm text-muted-foreground">
          <Inbox aria-hidden className="h-6 w-6" />
          No records found
        </div>
      )}
    </div>
  );
}
export const Td = ({ children, className, title }: { children: ReactNode; className?: string; title?: string }) => <td title={title} className={cx("px-4 py-3 align-middle first:pl-5 last:pr-5", className)}>{children}</td>;

/** Keep long notes readable on touch screens as well as with a mouse. */
export function RowNote({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      className={cx("block w-full text-left text-xs hover:underline", expanded ? "break-words" : "truncate")}
      aria-expanded={expanded}
      title={text}
      onClick={() => setExpanded(!expanded)}
    >
      {text}
    </button>
  );
}

/** A list page's card: filters on top, the table edge to edge, paging at the bottom. */
export function ListCard({ toolbar, footer, children }: { toolbar?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const { search } = useLocation();
  return (
    <section className="list-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-border bg-surface shadow-sm">
      {toolbar && <div className="list-toolbar flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">{toolbar}</div>}
      {/* A new page, filter or size starts at the beginning of the results. */}
      <div key={search} className="list-body min-h-0 flex-1 overflow-auto">{children}</div>
      {footer}
    </section>
  );
}

/** All / Individual / Team style switch. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; count?: number | undefined }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-input border border-border bg-page p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx("rounded-[8px] px-3 py-1.5 text-sm", value === o.value ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{o.count.toLocaleString("en-IN")}</span>}
        </button>
      ))}
    </div>
  );
}

export const Select = ({ className, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...rest} className={cx("h-9 rounded-input border border-border bg-background px-2 text-sm", className)} />
);

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  useEffect(() => {
    const t = setTimeout(() => draft !== value && onChange(draft), 350);
    return () => clearTimeout(t);
  }, [draft, value, onChange]);
  return (
    <div className="list-search relative w-full max-w-sm">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="pl-9" />
    </div>
  );
}

/** Page numbers with the first, last and nearby pages, gaps as "…". */
export function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const out: (number | "…")[] = [];
  let last = 0;
  for (const p of [...keep].sort((a, b) => a - b)) {
    if (p - last > 1) out.push("…");
    out.push(p);
    last = p;
  }
  return out;
}

export function Pager({
  page,
  pages,
  total,
  pageSize,
  onPage,
  onPageSize,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  onPage: (p: number) => void;
  onPageSize?: (n: number) => void;
}) {
  // Correct a stale bookmark once, even while the query still shows the old page.
  const correction = useRef<number | null>(null);
  useEffect(() => {
    if (page <= pages || pages < 1) correction.current = null;
    else if (correction.current !== pages) {
      correction.current = pages;
      onPage(pages);
    }
  }, [page, pages, onPage]);
  const from = total ? (Math.min(page, pages) - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="list-pager flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-page/50 px-4 py-2.5 text-sm">
      <div className="flex items-center gap-4 text-muted-foreground">
        <span className="font-medium tabular-nums text-foreground" aria-live="polite">
          {total ? `${from.toLocaleString("en-IN")}–${to.toLocaleString("en-IN")} of ${total.toLocaleString("en-IN")}` : "0 results"}
        </span>
        {onPageSize && (
          <label className="flex items-center gap-1.5">
            <span>Rows</span>
            <Select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} aria-label="Rows per page" className="!h-8 text-foreground">
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
        )}
      </div>
      {pages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pages">
          <Button className="!h-8 w-8 !px-0" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="page-summary hidden px-1 tabular-nums">{page} / {pages}</span>
          {pageList(page, pages).map((p, i) =>
            p === "…" ? (
              <span key={`gap${i}`} className="page-number px-1 text-muted-foreground">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onPage(p)}
                aria-current={p === page ? "page" : undefined}
                aria-label={`Page ${p}`}
                className={cx("page-number h-8 min-w-8 rounded-input px-2 tabular-nums", p === page ? "bg-primary font-medium text-primary-foreground shadow-sm" : "hover:bg-muted")}
              >
                {p}
              </button>
            ),
          )}
          <Button className="!h-8 w-8 !px-0" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </nav>
      )}
    </div>
  );
}

export function Loading() {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" /> Loading…
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  return <p role="alert" className="rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger [overflow-wrap:anywhere]">{error instanceof Error ? error.message : "Something went wrong."}</p>;
}

/** Shared confirmation form for admin actions and downloads. */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  disabled,
  tone = "primary",
  reason,
  children,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  disabled?: boolean;
  tone?: "primary" | "danger";
  reason?: { label: string; placeholder?: string };
  children?: ReactNode;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<unknown>;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setText("");
      setError(null);
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open]);
  const ok = !disabled && !busy && (!reason || text.trim().length >= 3);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => busy && e.preventDefault()} onClose={onClose} className="w-[calc(100%-1.5rem)] max-w-md rounded-card border border-border bg-background p-0 text-foreground shadow-xl [overflow-wrap:anywhere] backdrop:bg-foreground/40">
      <form
        method="dialog"
        className="space-y-4 p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ok) return;
          setBusy(true);
          setError(null);
          try {
            await onConfirm(text.trim());
            onClose();
          } catch (err) {
            setError(err);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-base font-semibold">{title}</h2>
          <button type="button" disabled={busy} onClick={onClose} className="rounded p-1 hover:bg-muted" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        {body && <div className="text-sm text-muted-foreground">{body}</div>}
        {children}
        {reason && (
          <Field label={reason.label} hint="Saved in the audit log.">
            {(id) => (
              <textarea
                id={id}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={reason.placeholder}
                rows={3}
                className="w-full rounded-input border border-border bg-background px-3 py-2 text-sm"
              />
            )}
          </Field>
        )}
        {error != null && <ErrorNote error={error} />}
        <div className="flex justify-end gap-2">
          <Button type="button" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" tone={tone} busy={busy} disabled={!ok}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}

export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-heading mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-[1_1_12rem] [overflow-wrap:anywhere]">
        <h2 className={cx("text-xl font-semibold", typeof title === "string" && "lg:hidden")}>{title}</h2>
        {sub && <p className={cx("mt-1 text-sm text-muted-foreground", typeof title === "string" && "lg:mt-0")}>{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function KeyValue({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="min-w-0 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
