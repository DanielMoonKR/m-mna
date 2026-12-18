import "server-only";

import { todayInKorea } from "@/lib/members";
import type { SessionStatus } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export type SessionListItem = {
  id: string;
  session_date: string;
  status: SessionStatus;
  goal: string | null;
  memberName: string;
  hasReflection: boolean;
};

type Row = {
  id: string;
  session_date: string;
  status: SessionStatus;
  goal: string | null;
  members: { display_name_or_code: string } | { display_name_or_code: string }[] | null;
  reflections: { id: string } | { id: string }[] | null;
};

function toItem(r: Row): SessionListItem {
  const m = Array.isArray(r.members) ? r.members[0] : r.members;
  const ref = Array.isArray(r.reflections) ? r.reflections[0] : r.reflections;
  return {
    id: r.id,
    session_date: r.session_date,
    status: r.status,
    goal: r.goal,
    memberName: m?.display_name_or_code ?? "",
    hasReflection: Boolean(ref),
  };
}

const COLUMNS = "id, session_date, status, goal, members(display_name_or_code), reflections(id)";

/**
 * 수업 목록 묶음.
 * - 오늘 수업: 날짜가 오늘(한국 시간)이고 아직 완료 전 (PRD 검토 C5)
 * - 예정·작성 중: 오늘이 아닌 완료 전 수업
 * - 회고 필요: 완료했지만 회고가 없는 수업
 * - 최근 완료
 */
export async function getSessionOverview(limit = 50) {
  const supabase = await createClient();
  const today = todayInKorea();
  const [open, completed] = await Promise.all([
    supabase.from("sessions").select(COLUMNS).neq("status", "completed").order("session_date").limit(limit),
    supabase
      .from("sessions")
      .select(COLUMNS)
      .eq("status", "completed")
      .order("session_date", { ascending: false })
      .order("completed_at", { ascending: false })
      .limit(100),
  ]);
  if (open.error || completed.error) {
    console.error("sessions overview failed", open.error?.code ?? completed.error?.code);
    return { error: true as const };
  }
  const openItems = (open.data as unknown as Row[]).map(toItem);
  const doneItems = (completed.data as unknown as Row[]).map(toItem);
  return {
    error: false as const,
    today: openItems.filter((s) => s.session_date === today),
    upcoming: openItems.filter((s) => s.session_date !== today),
    needsReflection: doneItems.filter((s) => !s.hasReflection),
    recentCompleted: doneItems.filter((s) => s.hasReflection).slice(0, 10),
  };
}
