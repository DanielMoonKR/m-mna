import Link from "next/link";
import { Chip } from "@/components/ui";
import { formatDate } from "@/lib/members";
import type { SessionListItem } from "@/lib/session-list";
import { SESSION_STATUS_LABELS } from "@/lib/sessions";

export function SessionRow({ s, href }: { s: SessionListItem; href?: string }) {
  const needsReflection = s.status === "completed" && !s.hasReflection;
  return (
    <Link
      href={href ?? `/app/sessions/${s.id}`}
      className="block rounded-card border border-sand bg-surface p-4 hover:border-primary"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-[16px] font-bold">{s.memberName}</p>
        {needsReflection ? <Chip tone="caution">회고 필요</Chip> : <Chip>{SESSION_STATUS_LABELS[s.status]}</Chip>}
      </div>
      <p className="text-sub mt-1 font-medium text-primary-dark">{formatDate(s.session_date)}</p>
      {s.goal && <p className="text-sub mt-1 line-clamp-1 text-muted">목표 · {s.goal}</p>}
    </Link>
  );
}
