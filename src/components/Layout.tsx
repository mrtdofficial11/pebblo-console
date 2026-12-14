import {
  Activity,
  Building2,
  Cpu,
  CreditCard,
  FolderKanban,
  Globe,
  LayoutDashboard,
  LifeBuoy,
  ListPlus,
  LogOut,
  Megaphone,
  Menu,
  X,
  ChevronDown,
  ScrollText,
  Search,
  Server,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSignOut } from "../lib/session";
import type { Me } from "../lib/types";
import { cx } from "./ui";

const NAV = [
  {
    group: "Business",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/growth", label: "Growth", icon: TrendingUp, adminOnly: true },
      { to: "/users", label: "Users", icon: Users },
      { to: "/workspaces", label: "Workspaces & plans", icon: Building2 },
      { to: "/payments", label: "Payments & GST", icon: CreditCard, adminOnly: true },
      { to: "/waitlist", label: "Waitlist", icon: ListPlus },
      { to: "/announcements", label: "Announcements", icon: Megaphone, adminOnly: true },
    ],
  },
  {
    group: "Product",
    items: [
      { to: "/projects", label: "Projects", icon: FolderKanban },
      { to: "/sites", label: "Published sites", icon: Globe },
      { to: "/ai", label: "AI usage & cost", icon: Cpu, adminOnly: true },
    ],
  },
  {
    group: "Operations",
    items: [
      { to: "/support", label: "Support", icon: LifeBuoy },
      { to: "/status", label: "Status page", icon: Activity },
      { to: "/system", label: "System", icon: Server },
      { to: "/audit", label: "Audit log", icon: ScrollText, adminOnly: true },
    ],
  },
] as { group: string; items: { to: string; label: string; icon: typeof Users; end?: boolean; adminOnly?: boolean }[] }[];

const TITLES: [RegExp, string][] = [
  [/^\/$/, "Overview"],
  [/^\/users\/.+/, "User"],
  [/^\/users/, "Users"],
  [/^\/workspaces\/.+/, "Workspace"],
  [/^\/workspaces/, "Workspaces & plans"],
  [/^\/payments/, "Payments & GST"],
  [/^\/growth/, "Growth"],
  [/^\/ai/, "AI usage & cost"],
  [/^\/projects\/.+/, "Project"],
  [/^\/projects/, "Projects"],
  [/^\/waitlist/, "Waitlist"],
  [/^\/announcements/, "Announcements"],
  [/^\/sites/, "Published sites"],
  [/^\/support/, "Support"],
  [/^\/status/, "Status page"],
  [/^\/system/, "System"],
  [/^\/audit/, "Audit log"],
  [/^\/search/, "Search"],
];

function GlobalSearch({ support }: { support: boolean }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const query = pathname === "/search" ? new URLSearchParams(search).get("q") ?? "" : "";
  const [q, setQ] = useState(query);
  useEffect(() => setQ(query), [query]);
  const ref = useRef<HTMLInputElement>(null);
  // "/" jumps to search from anywhere (not while typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <form
      role="search"
      className="relative min-w-0 flex-1 max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        ref={ref}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        placeholder={support ? "Search people or sites" : "Search admin…"}
        aria-label={support ? "Search people, workspaces and sites" : "Search people, workspaces, sites and payments"}
        className="h-9 w-full rounded-input border border-border bg-page pl-9 pr-2 text-sm sm:pr-10 placeholder:text-muted-foreground focus:bg-background"
      />
      <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border sm:block border-border px-1.5 text-[10px] text-muted-foreground">/</kbd>
    </form>
  );
}

function AccountMenu({ me }: { me: Me }) {
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        box.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const initials = me.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div ref={box} className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button aria-label={`Account for ${me.name}`} onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-input px-2 py-1.5 hover:bg-muted" aria-haspopup="menu" aria-expanded={open}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{initials || "A"}</span>
        <span className="hidden max-w-32 text-left text-xs leading-tight sm:block">
          <span className="block truncate font-medium">{me.name}</span>
          <span className="block text-muted-foreground">{me.role === "support" ? "Support" : "Super admin"}</span>
        </span>
        <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-2 w-64 rounded-card border border-border bg-background p-3 text-sm shadow-lg">
          <p className="truncate font-medium">{me.email}</p>
          <p className="mt-1 text-xs text-muted-foreground">Signed in until {new Date(me.sessionExpiresAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
          <p className={cx("mt-1 flex items-center gap-1 text-xs", me.twoFactor ? "text-ok" : "text-warn")}>
            <ShieldCheck className="h-3.5 w-3.5" /> Two-factor sign-in {me.twoFactor ? "on" : "off"}
          </p>
          <button role="menuitem" onClick={() => void signOut()} className="mt-3 flex w-full items-center gap-2 rounded-input px-2 py-2 text-left hover:bg-muted">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function Layout({ me, children }: { me: Me; children: ReactNode }) {
  const { pathname } = useLocation();
  const title = TITLES.find(([re]) => re.test(pathname))?.[1] ?? "Pebblo Admin";
  const nav = NAV.map((g) => ({ ...g, items: g.items.filter((i) => me.role !== "support" || !i.adminOnly) }));
  useEffect(() => {
    document.title = `${title} · Pebblo Admin`;
  }, [title]);

  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    drawer.current?.close();
    window.scrollTo(0, 0);
  }, [pathname]);
  const brand = (
    <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-5">
      <img src="/favicon.svg" alt="" className="h-7 w-7" />
      <span className="text-base font-semibold">Pebblo</span>
      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">Admin</span>
    </div>
  );
  const links = (
    <nav className="admin-nav flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Admin">
      {nav.map((g) => (
        <div key={g.group}>
          <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.group}</p>
          <div className="space-y-0.5">
            {g.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => drawer.current?.close()}
                className={({ isActive }) =>
                  cx(
                    "flex items-center gap-2.5 rounded-input px-3 py-2 text-sm",
                    isActive ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {label}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-dvh">
      <aside className="admin-sidebar sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface md:flex">
        {brand}
        {links}
        <p className="border-t border-border px-5 py-3 text-[11px] text-muted-foreground">Every change here is recorded in the audit log.</p>
      </aside>

      <div className="admin-content flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-2 border-b border-border bg-surface/95 px-3 sm:gap-4 sm:px-5 backdrop-blur lg:px-8">
          <button className="rounded-input p-2 hover:bg-muted md:hidden" aria-label="Open navigation" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="hidden min-w-48 shrink-0 text-xl font-semibold lg:block">{title}</h1>
          <GlobalSearch support={me.role === "support"} />
          <div className="ml-auto flex items-center gap-2">
            <AccountMenu me={me} />
          </div>
        </header>
        <dialog
          ref={drawer}
          aria-label="Admin navigation"
          className="m-0 h-dvh max-h-none w-72 bg-surface text-foreground backdrop:bg-foreground/40"
          onClick={(event) => { if (event.target === event.currentTarget) drawer.current?.close(); }}
        >
          <div className="flex h-full flex-col">
            {brand}
            <button className="absolute right-3 top-3 rounded-input p-2 hover:bg-muted" aria-label="Close navigation" onClick={() => drawer.current?.close()}>
              <X className="h-5 w-5" />
            </button>
            {links}
          </div>
        </dialog>
        <main className="w-full flex-1 px-3 py-5 sm:px-5 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
