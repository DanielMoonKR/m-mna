import "server-only";

import type { Member } from "@/lib/members";
import {
  EXERCISE_COLUMNS,
  REFLECTION_COLUMNS,
  SESSION_COLUMNS,
  UUID_RE,
  type Exercise,
  type Reflection,
  type Session,
} from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export type SessionMember = Pick<
  Member,
  "id" | "display_name_or_code" | "stage" | "pregnancy_week" | "postpartum_month" | "goals" | "exercise_history" | "member_reported_notes" | "coach_notes" | "status"
>;

export type SessionBundle = {
  session: Session;
  member: SessionMember;
  exercises: Exercise[];
  reflection: Reflection | null;
};

function fail(what: string, code?: string): never {
  console.error(`${what} select failed`, code);
  throw new Error("수업 정보를 불러오지 못했어요.");
}

/** 본인 수업 하나와 연결된 회원·운동·회고. 없거나 남의 수업이면(RLS) null */
export async function getSessionBundle(id: string): Promise<SessionBundle | null> {
  if (!UUID_RE.test(id)) return null;
  const supabase = await createClient();
  const { data: session, error } = await supabase.from("sessions").select(SESSION_COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("sessions", error.code);
  if (!session) return null;

  const [member, exercises, reflection] = await Promise.all([
    supabase
      .from("members")
      .select("id, display_name_or_code, stage, pregnancy_week, postpartum_month, goals, exercise_history, member_reported_notes, coach_notes, status")
      .eq("id", session.member_id)
      .single(),
    supabase.from("session_exercises").select(EXERCISE_COLUMNS).eq("session_id", id).order("sort_order"),
    supabase.from("reflections").select(REFLECTION_COLUMNS).eq("session_id", id).maybeSingle(),
  ]);
  if (member.error) fail("members", member.error.code);
  if (exercises.error) fail("session_exercises", exercises.error.code);
  if (reflection.error) fail("reflections", reflection.error.code);

  return {
    session: session as Session,
    member: member.data as SessionMember,
    exercises: (exercises.data ?? []) as Exercise[],
    reflection: (reflection.data as Reflection | null) ?? null,
  };
}

export type PreviousReflection = Reflection & { session_date: string };

/**
 * 회원의 지난 회고 중 가장 최근 것 (REF-02: 다음 수업에 노출).
 * beforeSessionId를 주면 그 수업은 빼고 찾는다.
 */
export async function getLatestReflection(memberId: string, beforeSessionId?: string): Promise<PreviousReflection | null> {
  const supabase = await createClient();
  let q = supabase
    .from("sessions")
    .select(`session_date, reflections!inner(${REFLECTION_COLUMNS})`)
    .eq("member_id", memberId)
    .eq("status", "completed")
    .order("session_date", { ascending: false })
    .order("completed_at", { ascending: false })
    .limit(1);
  if (beforeSessionId) q = q.neq("id", beforeSessionId);
  const { data, error } = await q;
  if (error) fail("latest reflection", error.code);
  const row = data?.[0] as { session_date: string; reflections: Reflection | Reflection[] } | undefined;
  if (!row) return null;
  const r = Array.isArray(row.reflections) ? row.reflections[0] : row.reflections;
  return r ? { ...r, session_date: row.session_date } : null;
}

/** 본인이 써 온 운동 이름 (자동완성용, PRD 검토 C7) */
export async function getExerciseNames(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("session_exercises")
    .select("exercise_name")
    .order("created_at", { ascending: false })
    .limit(300);
  return [...new Set((data ?? []).map((r) => r.exercise_name as string))].slice(0, 100);
}
