import type { Currency } from "./format";

export type Plan = "free" | "starter" | "pro" | "agency";
export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
  more: boolean;
}
export type AccountType = "individual" | "team";
export interface Me {
  id: string;
  email: string;
  name: string;
  twoFactor: boolean;
  role: Role;
  sessionExpiresAt: string;
}
/** admin: everything. support: people and projects, no money, plans, deletions or announcements. */
export type Role = "admin" | "support";
export interface Overview {
  users: { total: number; new7: number; new30: number; suspended: number; unverified: number; twoFactor: number };
  workspaces: number;
  accounts: { teamWorkspaces: number; individualWorkspaces: number; peopleInTeams: number; individuals: number };
  waitlist: number;
  plans: { byPlan: Partial<Record<Plan, number>>; complimentary: number; pastDue: number; paying: number };
  /** Null for support teammates. */
  mrr: Record<Currency, number> | null;
  revenue30: (Record<Currency, number> & { payments: number }) | null;
  failedPayments7: number | null;
  projects: { total: number; published: number; takenDown: number };
  scans7: number;
  support: { last7: number; undelivered: number };
  email: { waiting: number; givenUp: number };
  jobsFailing: number;
  alertsFiring: number;
  lastBackup: { status: string; at: string | null; bytes: number | null } | null;
  signups: { day: string; n: number }[];
}
export interface UserRow {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  twoFactor: boolean;
  suspended: { at: string; reason: string | null } | null;
  currency: Currency;
  country: string | null;
  createdAt: string;
  lastActive?: string | null;
  type?: AccountType;
  workspaceCount?: number;
}
export interface Order {
  id: string;
  workspaceId: string;
  userId: string | null;
  item: string;
  currency: Currency;
  amount: number;
  tax: number;
  total: number;
  provider: string;
  providerPaymentId: string | null;
  status: "created" | "paid" | "failed" | "expired";
  failureReason: string | null;
  auto: boolean;
  invoiceId: string | null;
  createdAt: string;
  paidAt: string | null;
  email?: string | null;
  workspace?: string | null;
}
export interface AuditEntry {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: Record<string, unknown>;
  ip: string | null;
  at: string;
}
export interface UserDetail extends UserRow {
  timeZone: string;
  language: string;
  onboarding: { goal?: string; tools?: string[]; country?: string; building?: string } | null;
  hasPassword: boolean;
  workspaces: { id: string; name: string; role: string; status: string; plan: Plan | null; planStatus: string | null; members: number; type: AccountType }[];
  sessions: { id: string; device: string; ip: string | null; createdAt: string; lastActive: string; expiresAt: string }[];
  logins: { device: string; ip: string | null; result: "success" | "failed"; at: string }[];
  orders: Order[];
  audit: AuditEntry[];
}
export interface WorkspaceRow {
  id: string;
  name: string;
  type: AccountType;
  invited: number;
  createdAt: string;
  plan: Plan;
  cycle: "monthly" | "annual";
  currency: Currency;
  status: string;
  complimentary: boolean;
  members: number;
  projects: number;
  owner: string | null;
}
export interface Meter {
  used: number;
  total: number;
}
export interface WorkspaceDetail {
  id: string;
  name: string;
  aiPaused: { at: string; reason: string | null } | null;
  createdAt: string;
  subscription: {
    plan: Plan;
    cycle: string;
    currency: Currency;
    status: string;
    renewsAt: string;
    periodStart: string;
    paidVia: "mock" | "gateway" | null;
    complimentary: boolean;
    cancelReason?: string;
    graceUntil?: string;
    scheduledChange?: { plan: Plan; cycle: string; at: string };
  };
  usage: { credits: Meter; scans: Meter; aiFixes: Meter; projects: Meter; seats: Meter; creditCap: number | null; resetsAt: string };
  bonus: { credits: number; aiFixes: number };
  members: { id: string; userId: string | null; email: string; role: string; status: string; name: string | null }[];
  projects: { id: string; name: string; status: string; source: string; liveUrl: string | null; score: number | null; takenDown: { at: string; reason: string | null } | null; updatedAt: string }[];
  orders: Order[];
  invoices: { id: string; number: string; item: string; amount: number; tax: number; total: number; currency: Currency; status: string; createdAt: string }[];
  audit: AuditEntry[];
}
export interface SiteRow {
  id: string;
  name: string;
  liveUrl: string | null;
  workspaceId: string;
  workspace: string;
  score: number | null;
  takenDown: { at: string; reason: string | null } | null;
  updatedAt: string;
}
export interface Ticket {
  id: string;
  reference: string;
  userId: string | null;
  workspaceId: string | null;
  email: string;
  name: string;
  subject: string;
  message: string;
  createdAt: string;
  delivered: boolean;
  attempts: number;
  lastError: string | null;
}
export interface SystemInfo {
  release: string | null;
  environment: string;
  node: string;
  uptimeSeconds: number;
  providers: Record<string, string | boolean | number>;
  jobs: { name: string; lastSuccessAt: string | null; lastFailureAt: string | null; failures: number; lastError: string | null }[];
  backups: { id: string; status: string; bytes: number | null; error: string | null; startedAt: string | null; finishedAt: string | null }[];
  alerts: { key: string; firing: boolean; summary: string; since: string | null }[];
  emails: { id: string; kind: string; workspaceId: string; attempts: number; lastError: string | null; createdAt: string | null; givenUp: boolean }[];
}
export type Health = "up" | "degraded" | "down";
export interface Incident {
  id: string;
  title: string;
  impact: "minor" | "major" | "critical";
  status: "investigating" | "identified" | "monitoring" | "resolved";
  components: string[];
  createdAt: string;
  resolvedAt: string | null;
  updates: { id: string; status: string; body: string; createdAt: string }[];
}
export interface PublicStatus {
  overall: Health;
  components: { id: string; name: string; status: Health; uptime: number | null }[];
  active: Incident[];
  past: Incident[];
}

type Cost = { usd: number; runs: number; inputTokens: number; outputTokens: number };
export interface AiUsage {
  days: number;
  totals: Cost & { last24Usd: number };
  series: { day: string; usd: number; runs: number }[];
  models: (Cost & { model: string })[];
  top: (Cost & { id: string; name: string; plan: Plan; paused: { at: string; reason: string | null } | null; last24Usd: number })[];
  spikes: { id: string; name: string; plan: Plan; paused: { at: string; reason: string | null } | null; last24Usd: number; dailyAverageUsd: number; runs: number }[];
  pausedWorkspaces: number;
}
export interface GrowthMonth {
  month: string;
  signups: number;
  ranLaunchCheck: number;
  becamePaying: number;
  newPayingWorkspaces: number;
  cancellations: number;
  revenue: Record<Currency, number>;
  mrr: Record<Currency, number>;
  conversion: number | null;
  activation: number | null;
}
export interface ProjectRow {
  id: string;
  name: string;
  workspaceId: string;
  workspace: string;
  source: string;
  status: "draft" | "live" | "needs_attention";
  score: number | null;
  liveUrl: string | null;
  takenDown: boolean;
  scans: number;
  lastScan: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface ProjectDetail {
  id: string;
  name: string;
  workspaceId: string;
  workspace: string;
  source: string;
  status: string;
  platform: string;
  score: number | null;
  liveUrl: string | null;
  github: string | null;
  takenDown: { at: string; reason: string | null } | null;
  createdBy: { id: string; name: string; email: string } | null;
  createdAt: string;
  updatedAt: string;
  ai: { runs: number; credits: number; last: string | null };
  scans: { id: string; status: string; trigger: string; score: number | null; counts: Record<string, number> | null; startedAt: string; finishedAt: string | null }[];
  issues: { id: string; severity: "critical" | "high" | "medium" | "low"; category: string; title: string; file: string | null; line: number | null; status: string }[];
}
export interface WaitlistRow {
  id: string;
  email: string;
  source: string;
  signedUp: boolean;
  createdAt: string;
}
export type Audience = "all" | "paying" | "free" | "teams";
export interface Announcement {
  id: string;
  kind: "news" | "service";
  audience: Audience;
  subject: string;
  body: string;
  buttonLabel: string | null;
  buttonUrl: string | null;
  by: string;
  recipients: number;
  sent: number;
  failed: number;
  createdAt: string;
}
