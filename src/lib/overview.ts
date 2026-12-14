import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { Overview } from "./types";

/** The overview numbers, shared by the pages that show counts (cached for a minute). */
export const useOverview = () => useQuery({ queryKey: ["overview"], queryFn: () => api.get<Overview>("/admin/overview"), staleTime: 60_000 });
