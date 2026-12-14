import { useQueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Loading } from "./components/ui";
import { ApiError, APP_URL } from "./lib/api";
import { useAdmin, useIsAdmin, useSignOut } from "./lib/session";
import { AiPage } from "./pages/Ai";
import { AnnouncementsPage } from "./pages/Announcements";
import { AuditPage } from "./pages/Audit";
import { GrowthPage } from "./pages/Growth";
import { ProjectPage, ProjectsPage } from "./pages/Projects";
import { WaitlistPage } from "./pages/Waitlist";
import { LoginPage } from "./pages/Login";
import { NotFoundPage } from "./pages/NotFound";
import { OverviewPage } from "./pages/Overview";
import { PaymentsPage } from "./pages/Payments";
import { SearchPage } from "./pages/Search";
import { SitesPage } from "./pages/Sites";
import { StatusPage } from "./pages/Status";
import { SupportPage } from "./pages/Support";
import { SystemPage } from "./pages/System";
import { UserPage } from "./pages/User";
import { UsersPage } from "./pages/Users";
import { WorkspacePage } from "./pages/Workspace";
import { WorkspacesPage } from "./pages/Workspaces";

export function App() {
  const me = useAdmin();
  const qc = useQueryClient();
  const signOut = useSignOut();

  // Any request that finds the session gone (or too old for admin) sends the admin back to sign-in.
  useEffect(
    () =>
      qc.getQueryCache().subscribe((e) => {
        const err = e.query.state.error;
        if (e.type === "updated" && err instanceof ApiError && err.status === 401 && e.query.queryKey[0] !== "me") void qc.invalidateQueries({ queryKey: ["me"] });
      }),
    [qc],
  );

  if (me.isPending) return <Loading />;
  if (me.error) {
    const e = me.error;
    if (e.status === 401 || e.code === "network") return <LoginPage note={e.code === "admin_reauth" ? e.message : e.code === "network" ? e.message : undefined} />;
    return (
      <div className="mx-auto mt-24 max-w-md space-y-4 px-5 text-center">
        <h1 className="text-lg font-semibold">{e.code === "admin_needs_2fa" ? "Two-factor sign-in needed" : "Not an admin account"}</h1>
        <p className="text-sm text-muted-foreground">{e.message}</p>
        {e.code === "admin_needs_2fa" && (
          <a className="inline-block text-sm font-medium text-primary underline" href={`${APP_URL}/app/settings`}>
            Open Pebblo settings
          </a>
        )}
        <div>
          <button className="text-sm underline" onClick={() => void signOut()}>
            Sign in with another account
          </button>
        </div>
      </div>
    );
  }

  return (
    <Layout me={me.data}>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/users/:id" element={<UserPage />} />
        <Route path="/workspaces" element={<WorkspacesPage />} />
        <Route path="/workspaces/:id" element={<WorkspacePage />} />
        <Route
          path="/payments"
          element={
            <AdminOnly>
              <PaymentsPage />
            </AdminOnly>
          }
        />
        <Route
          path="/growth"
          element={
            <AdminOnly>
              <GrowthPage />
            </AdminOnly>
          }
        />
        <Route
          path="/ai"
          element={
            <AdminOnly>
              <AiPage />
            </AdminOnly>
          }
        />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:id" element={<ProjectPage />} />
        <Route path="/waitlist" element={<WaitlistPage />} />
        <Route
          path="/announcements"
          element={
            <AdminOnly>
              <AnnouncementsPage />
            </AdminOnly>
          }
        />
        <Route path="/sites" element={<SitesPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/status" element={<StatusPage />} />
        <Route path="/system" element={<SystemPage />} />
        <Route
          path="/audit"
          element={
            <AdminOnly>
              <AuditPage />
            </AdminOnly>
          }
        />
        <Route path="/search" element={<SearchPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}

/** Pages a support teammate cannot open (money, AI costs, announcements, the audit log). */
function AdminOnly({ children }: { children: ReactNode }) {
  const isAdmin = useIsAdmin();
  if (isAdmin) return <>{children}</>;
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <h2 className="text-lg font-semibold">Admins only</h2>
      <p className="mt-2 text-sm text-muted-foreground">Your account has the support role. Ask a Pebblo admin if you need this page.</p>
    </div>
  );
}
