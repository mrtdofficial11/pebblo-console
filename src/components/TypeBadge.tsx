import { User, Users } from "lucide-react";
import type { AccountType } from "../lib/types";

/** Individual (one person) or Team (a workspace two or more people use). */
export function TypeBadge({ type }: { type: AccountType | undefined }) {
  if (!type) return null;
  return type === "team" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-info/10 px-2 py-0.5 text-xs font-medium text-info">
      <Users className="h-3 w-3" aria-hidden /> Team
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      <User className="h-3 w-3" aria-hidden /> Individual
    </span>
  );
}
