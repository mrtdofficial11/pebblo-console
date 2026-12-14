import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "./api";
import type { Me } from "./types";

/** The signed-in admin, or the reason they cannot use the console. */
export function useAdmin() {
  return useQuery<Me, ApiError>({ queryKey: ["me"], queryFn: () => api.get<Me>("/admin/me"), retry: false, staleTime: 60_000 });
}

/** Ends the session, then reloads the page so nothing loaded as an admin stays in memory. */
export function useSignOut() {
  return async () => {
    await api.post("/auth/logout").catch(() => undefined);
    window.location.assign("/");
  };
}

/** True for full admins; false for support teammates (who cannot see money or change plans). */
export function useIsAdmin() {
  return useAdmin().data?.role !== "support";
}
