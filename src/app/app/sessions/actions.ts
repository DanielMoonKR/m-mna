"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentExpert } from "@/lib/auth";
import {
  ACTUAL_NOTES_MAX,
  ACTUAL_STATUS_OPTIONS,
  EXERCISE_MAX,
  nullIfEmpty,
  parseExercises,
  PLAN_FIELDS,
  REFLECTION_FIELDS,
  TEXT_MAX,
  UUID_RE,
  type ExerciseDraft,
} from "@/lib/sessions";
import { readContent } from "@/lib/programs";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  status: "idle" | "error";
  message?: string;
  errors?: Record<string, string>;
  /** 오류로 돌아올 때 입력값을 되살리는 데 쓴다 */
  values?: Record<string, string>;
  attempt?: number;
};

type Supabase = Awaited<ReturnType<typeof createClient>>;

const SAVE_FAILED = "저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function err(prev: FormState, message: string, extra: Partial<FormState> = {}): FormState {
  return { status: "error", message, attempt: (prev.attempt ?? 0) + 1, ...extra };
}

async function activeExpertOrRedirect(next: string) {
  const expert = await getCurrentExpert();
  if (!expert) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (expert.status !== "active") redirect("/app");
  return expert;
}

/** 감사 기록: 행동과 ID만. 수업·회고 본문은 넣지 않는다. */
async function audit(supabase: Supabase, action: string, entityType: string, entityId: string) {
  const { error } = await supabase
    .from("audit_events")
    .insert({ action, entity_type: entityType, entity_id: entityId, metadata_minimal: {} });
  if (error) console.error("audit insert failed", action, error.code);
}

function done(path: string): never {
  revalidatePath("/app", "layout");
  redirect(path);
}

/** 운동 목록을 화면 순서대로 저장: 남은 항목은 수정, 새 항목은 추가, 빠진 항목은 삭제 */
async function syncExercises(supabase: Supabase, sessionId: string, items: ExerciseDraft[]): Promise<boolean> {
  const { data: existing, error } = await supabase.from("session_exercises").select("id").eq("session_id", sessionId);
  if (error) return false;
  const existingIds = new Set((existing ?? []).map((r) => r.id as string));
  const keepIds = new Set(items.filter((i) => i.id && existingIds.has(i.id)).map((i) => i.id!));

  const toDelete = [...existingIds].filter((id) => !keepIds.has(id));
  if (toDelete.length > 0) {
    const { error: e } = await supabase.from("session_exercises").delete().in("id", toDelete);
    if (e) return false;
  }
  for (const [index, item] of items.entries()) {
    const row = {
      sort_order: index,
      exercise_name: item.exercise_name,
      purpose: nullIfEmpty(item.purpose),
      selection_reason: nullIfEmpty(item.selection_reason),
      dosage_note: nullIfEmpty(item.dosage_note),
      cueing_note: nullIfEmpty(item.cueing_note),
      alternative_note: nullIfEmpty(item.alternative_note),
    };
    const { error: e } =
      item.id && keepIds.has(item.id)
        ? await supabase.from("session_exercises").update(row).eq("id", item.id)
        : await supabase.from("session_exercises").insert({ ...row, session_id: sessionId });
    if (e) return false;
  }
  return true;
}

// ---------------------------------------------------------------------
// 새 수업 (회원·날짜 선택 → 작성 중 상태로 만들고 설계 화면으로)
// ---------------------------------------------------------------------
export async function createSession(prev: FormState, formData: FormData): Promise<FormState> {
  await activeExpertOrRedirect("/app/sessions/new");
  const memberId = String(formData.get("memberId") ?? "");
  const sessionDate = String(formData.get("sessionDate") ?? "").trim();
  const copyPrevious = formData.get("copyPrevious") === "on";
  const programId = String(formData.get("programId") ?? "");
  const values = { memberId, sessionDate, copyPrevious: copyPrevious ? "on" : "", programId };

  const errors: Record<string, string> = {};
  if (!UUID_RE.test(memberId)) errors.memberId = "회원을 골라 주세요.";
  if (!isValidDate(sessionDate)) errors.sessionDate = "수업 날짜를 확인해 주세요.";
  if (programId && !UUID_RE.test(programId)) errors.programId = "프로그램을 다시 골라 주세요.";
  if (Object.keys(errors).length > 0) return err(prev, "입력한 내용을 확인해 주세요.", { errors, values });

  const supabase = await createClient();
  let copied: ExerciseDraft[] = [];
  if (programId) {
    // 프로그램으로 수업 시작 (PRD 검토 C3): 프로그램 최신 버전의 운동 순서를 복사. 본인 프로그램만(RLS)
    const { data: versions, error: vError } = await supabase
      .from("program_versions")
      .select("content_json")
      .eq("program_id", programId)
      .order("version_no", { ascending: false })
      .limit(1);
    if (vError || !versions?.[0]) {
      return err(prev, "프로그램을 찾을 수 없어요.", { errors: { programId: "프로그램을 다시 골라 주세요." }, values });
    }
    copied = readContent(versions[0].content_json).exercises.slice(0, EXERCISE_MAX);
  } else if (copyPrevious) {
    // 지난 수업 운동 불러오기 (PRD 검토 C2): 가장 최근 수업의 운동 목록만 복사
    const { data: last } = await supabase
      .from("sessions")
      .select("id")
      .eq("member_id", memberId)
      .order("session_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1);
    if (last?.[0]) {
      // 지난 수업에서 제외한 운동은 빼고, 실제로 한 운동(추가 포함)을 순서대로 가져온다
      const { data: ex } = await supabase
        .from("session_exercises")
        .select("exercise_name, purpose, selection_reason, dosage_note, cueing_note, alternative_note")
        .eq("session_id", last[0].id)
        .neq("actual_status", "skipped")
        .order("sort_order");
      const rows = (ex ?? []) as Record<string, string | null>[];
      copied = rows.slice(0, EXERCISE_MAX).map((r) => ({
        exercise_name: r.exercise_name ?? "",
        purpose: r.purpose ?? "",
        selection_reason: r.selection_reason ?? "",
        dosage_note: r.dosage_note ?? "",
        cueing_note: r.cueing_note ?? "",
        alternative_note: r.alternative_note ?? "",
      }));
    }
  }

  const { data, error } = await supabase
    .from("sessions")
    .insert({ member_id: memberId, session_date: sessionDate, status: "draft" })
    .select("id")
    .single();
  if (error || !data) {
    console.error("sessions insert failed", error?.code);
    // 남의 회원이면 외래키 제약으로 실패한다
    return err(prev, error?.code === "23503" ? "회원을 찾을 수 없어요." : SAVE_FAILED, { values });
  }

  if (copied.length > 0 && !(await syncExercises(supabase, data.id, copied))) {
    console.error("copy exercises failed");
  }
  await audit(supabase, programId ? "session_created_from_program" : "session_plan_created", "sessions", data.id);
  done(`/app/sessions/${data.id}/edit?new=1`);
}

// ---------------------------------------------------------------------
// 수업 설계 저장 (상태/관찰 → 목표 → 전략 → 운동)
// ---------------------------------------------------------------------
export async function savePlan(sessionId: string, prev: FormState, formData: FormData): Promise<FormState> {
  if (!UUID_RE.test(sessionId)) redirect("/app/sessions");
  await activeExpertOrRedirect(`/app/sessions/${sessionId}/edit`);

  const values: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const f of PLAN_FIELDS) {
    const v = String(formData.get(f.key) ?? "").trim();
    values[f.key] = v;
    if (v.length > TEXT_MAX) errors[f.key] = `${TEXT_MAX.toLocaleString()}자 이내로 적어 주세요.`;
  }
  const sessionDate = String(formData.get("sessionDate") ?? "").trim();
  values.sessionDate = sessionDate;
  if (!isValidDate(sessionDate)) errors.sessionDate = "수업 날짜를 확인해 주세요.";
  const intent = String(formData.get("intent") ?? "draft");
  const status = intent === "scheduled" ? "scheduled" : "draft";
  const exercisesRaw = String(formData.get("exercises") ?? "[]");
  values.exercises = exercisesRaw;

  const parsed = parseExercises(exercisesRaw);
  if (!parsed.ok) errors.exercises = parsed.message;
  if (Object.keys(errors).length > 0) return err(prev, "입력한 내용을 확인해 주세요.", { errors, values });
  if (!parsed.ok) return err(prev, "입력한 내용을 확인해 주세요.");

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("sessions")
    .select("id, status")
    .eq("id", sessionId)
    .maybeSingle();
  if (readError) return err(prev, SAVE_FAILED, { values });
  if (!current) return err(prev, "수업을 찾을 수 없어요.", { values });
  if (current.status === "completed") return err(prev, "완료한 수업의 설계는 바꿀 수 없어요.", { values });

  const update: Record<string, string | null> = { session_date: sessionDate, status };
  for (const f of PLAN_FIELDS) update[f.key] = nullIfEmpty(values[f.key]);
  const { error } = await supabase.from("sessions").update(update).eq("id", sessionId);
  if (error) {
    console.error("sessions update failed", error.code);
    return err(prev, SAVE_FAILED, { values });
  }
  if (!(await syncExercises(supabase, sessionId, parsed.items))) {
    return err(prev, "운동 목록을 저장하지 못했어요. 다시 시도해 주세요.", { values });
  }

  await audit(supabase, "session_plan_saved", "sessions", sessionId);
  done(`/app/sessions/${sessionId}?saved=${status}`);
}

// ---------------------------------------------------------------------
// 수업 완료 (계획과 실제를 구분해 저장) → 회고로 이동
// ---------------------------------------------------------------------
export async function completeSession(sessionId: string, prev: FormState, formData: FormData): Promise<FormState> {
  if (!UUID_RE.test(sessionId)) redirect("/app/sessions");
  await activeExpertOrRedirect(`/app/sessions/${sessionId}/complete`);

  const actualNotes = String(formData.get("actualNotes") ?? "").trim();
  const addedRaw = String(formData.get("added") ?? "[]");
  const values: Record<string, string> = { actualNotes, added: addedRaw };
  const errors: Record<string, string> = {};
  if (actualNotes.length > ACTUAL_NOTES_MAX) errors.actualNotes = `${ACTUAL_NOTES_MAX.toLocaleString()}자 이내로 적어 주세요.`;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("sessions")
    .select("id, status")
    .eq("id", sessionId)
    .maybeSingle();
  if (readError) return err(prev, SAVE_FAILED, { values });
  if (!current) return err(prev, "수업을 찾을 수 없어요.", { values });
  if (current.status === "completed") done(`/app/sessions/${sessionId}/reflection`);

  const { data: planned, error: exError } = await supabase
    .from("session_exercises")
    .select("id, sort_order")
    .eq("session_id", sessionId)
    .order("sort_order");
  if (exError) return err(prev, SAVE_FAILED, { values });

  const allowed = new Set<string>(ACTUAL_STATUS_OPTIONS.map((o) => o.value));
  const statuses: { id: string; status: string }[] = [];
  for (const ex of planned ?? []) {
    const v = String(formData.get(`status_${ex.id}`) ?? "");
    values[`status_${ex.id}`] = v;
    if (!allowed.has(v)) errors[`status_${ex.id}`] = "실제로 어떻게 했는지 골라 주세요.";
    else statuses.push({ id: ex.id as string, status: v });
  }

  const added = parseExercises(addedRaw);
  if (!added.ok) errors.added = added.message;
  else if ((planned?.length ?? 0) + added.items.length > EXERCISE_MAX + 10) errors.added = "운동이 너무 많아요.";
  if (Object.keys(errors).length > 0 || !added.ok) return err(prev, "입력한 내용을 확인해 주세요.", { errors, values });

  for (const s of statuses) {
    const { error } = await supabase.from("session_exercises").update({ actual_status: s.status }).eq("id", s.id);
    if (error) return err(prev, SAVE_FAILED, { values });
  }
  const start = (planned?.length ?? 0) > 0 ? Math.max(...planned!.map((p) => p.sort_order as number)) + 1 : 0;
  for (const [i, item] of added.items.entries()) {
    const { error } = await supabase.from("session_exercises").insert({
      session_id: sessionId,
      sort_order: start + i,
      actual_status: "added",
      exercise_name: item.exercise_name,
      purpose: nullIfEmpty(item.purpose),
      selection_reason: nullIfEmpty(item.selection_reason),
      dosage_note: nullIfEmpty(item.dosage_note),
      cueing_note: nullIfEmpty(item.cueing_note),
      alternative_note: nullIfEmpty(item.alternative_note),
    });
    if (error) {
      console.error("added exercise insert failed", error.code);
      return err(prev, SAVE_FAILED, { values });
    }
  }

  const { error } = await supabase
    .from("sessions")
    .update({ status: "completed", completed_at: new Date().toISOString(), actual_notes: nullIfEmpty(actualNotes) })
    .eq("id", sessionId);
  if (error) {
    console.error("session complete failed", error.code);
    return err(prev, SAVE_FAILED, { values });
  }

  await audit(supabase, "session_completed", "sessions", sessionId);
  done(`/app/sessions/${sessionId}/reflection?completed=1`);
}

// ---------------------------------------------------------------------
// 회고 저장 (완료한 수업만, 수업당 1개)
// ---------------------------------------------------------------------
export async function saveReflection(sessionId: string, prev: FormState, formData: FormData): Promise<FormState> {
  if (!UUID_RE.test(sessionId)) redirect("/app/sessions");
  await activeExpertOrRedirect(`/app/sessions/${sessionId}/reflection`);

  const values: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const f of REFLECTION_FIELDS) {
    const v = String(formData.get(f.key) ?? "").trim();
    values[f.key] = v;
    if (v.length > TEXT_MAX) errors[f.key] = `${TEXT_MAX.toLocaleString()}자 이내로 적어 주세요.`;
  }
  if (Object.keys(errors).length > 0) return err(prev, "입력한 내용을 확인해 주세요.", { errors, values });
  if (REFLECTION_FIELDS.every((f) => !values[f.key])) {
    return err(prev, "한 칸 이상 적어 주세요. 짧게 한 줄만 적어도 괜찮아요.", { values });
  }

  const supabase = await createClient();
  const { data: session, error: readError } = await supabase
    .from("sessions")
    .select("id, status")
    .eq("id", sessionId)
    .maybeSingle();
  if (readError) return err(prev, SAVE_FAILED, { values });
  if (!session) return err(prev, "수업을 찾을 수 없어요.", { values });
  if (session.status !== "completed") return err(prev, "수업을 완료한 뒤에 회고를 쓸 수 있어요.", { values });

  const { data: existing } = await supabase.from("reflections").select("id").eq("session_id", sessionId).maybeSingle();
  const row: Record<string, string | null> = {};
  for (const f of REFLECTION_FIELDS) row[f.key] = nullIfEmpty(values[f.key]);

  const { data, error } = existing
    ? await supabase.from("reflections").update(row).eq("id", existing.id).select("id").single()
    : await supabase.from("reflections").insert({ ...row, session_id: sessionId }).select("id").single();
  if (error || !data) {
    console.error("reflection save failed", error?.code);
    return err(prev, SAVE_FAILED, { values });
  }

  await audit(supabase, existing ? "reflection_updated" : "reflection_created", "reflections", data.id);
  done(`/app/sessions/${sessionId}?saved=reflection`);
}

// ---------------------------------------------------------------------
// 수업 삭제 (운동 항목·회고 함께 삭제)
// ---------------------------------------------------------------------
export type ActionState = { status: "idle" | "error"; message?: string };

export async function deleteSession(sessionId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!UUID_RE.test(sessionId)) redirect("/app/sessions");
  await activeExpertOrRedirect(`/app/sessions/${sessionId}`);
  if (formData.get("confirm") !== "delete") return { status: "error", message: "삭제를 확인해 주세요." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("sessions").delete().eq("id", sessionId).select("member_id");
  if (error || !data || data.length === 0) {
    if (error) console.error("sessions delete failed", error.code);
    return { status: "error", message: "삭제하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  await audit(supabase, "session_deleted", "sessions", sessionId);
  done(`/app/members/${data[0].member_id}?saved=session_deleted`);
}
