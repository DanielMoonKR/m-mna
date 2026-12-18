// 수업(sessions)·운동 항목·회고 공통 정의. DB 제약(supabase/migrations)과 값이 같아야 한다.

export type SessionStatus = "draft" | "scheduled" | "completed";
export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  draft: "작성 중",
  scheduled: "예정",
  completed: "완료",
};

export type ExerciseActualStatus = "planned" | "done" | "modified" | "skipped" | "added";
/** 수업 완료 화면에서 고르는 실제 수행 상태 (PRD 검토 C6) */
export const ACTUAL_STATUS_OPTIONS = [
  { value: "done", label: "계획대로" },
  { value: "modified", label: "변경" },
  { value: "skipped", label: "제외" },
] as const;
export const ACTUAL_STATUS_LABELS: Record<ExerciseActualStatus, string> = {
  planned: "계획",
  done: "계획대로",
  modified: "변경",
  skipped: "제외",
  added: "추가",
};

export const EXERCISE_MAX = 20;
export const TEXT_MAX = 2000;
export const ACTUAL_NOTES_MAX = 4000;

/** 운동 항목 필드와 길이 상한 (DB check 제약과 같게) */
export const EXERCISE_FIELDS = [
  { key: "exercise_name", label: "운동명", max: 100, required: true },
  { key: "purpose", label: "목적", max: 1000 },
  { key: "selection_reason", label: "선택 이유", max: 1000, hint: "이 운동을 지금 선택한 이유를 기록해보세요." },
  { key: "dosage_note", label: "강도·반복 메모", max: 500 },
  { key: "cueing_note", label: "큐잉", max: 1000 },
  { key: "alternative_note", label: "대체안", max: 1000 },
] as const;
export type ExerciseFieldKey = (typeof EXERCISE_FIELDS)[number]["key"];

export type ExerciseDraft = { id?: string } & Record<ExerciseFieldKey, string>;

export type Exercise = {
  id: string;
  sort_order: number;
  actual_status: ExerciseActualStatus;
} & Record<ExerciseFieldKey, string | null>;

export const EXERCISE_COLUMNS =
  "id, sort_order, exercise_name, purpose, selection_reason, dosage_note, cueing_note, alternative_note, actual_status";

export type Session = {
  id: string;
  member_id: string;
  session_date: string;
  status: SessionStatus;
  pre_session_condition: string | null;
  member_feedback: string | null;
  observation_points: string | null;
  goal: string | null;
  strategy: string | null;
  actual_notes: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export const SESSION_COLUMNS =
  "id, member_id, session_date, status, pre_session_condition, member_feedback, observation_points, goal, strategy, actual_notes, completed_at, created_at, updated_at";

/** 수업 설계 입력칸 (PRD 11.1: 상태/관찰 → 목표 → 전략 → 운동) */
export const PLAN_FIELDS = [
  {
    key: "pre_session_condition",
    label: "오늘 컨디션",
    hint: "회원이 오늘 공유한 컨디션(수면, 피로 등)",
    section: "state",
  },
  {
    key: "member_feedback",
    label: "회원이 새로 이야기한 것",
    hint: "지난 수업 이후 회원이 직접 표현한 변화나 불편감",
    section: "state",
  },
  {
    key: "observation_points",
    label: "오늘 확인할 점",
    hint: "오늘 이 회원에게 가장 먼저 확인하고 싶은 것은 무엇인가요?",
    section: "state",
  },
  {
    key: "goal",
    label: "오늘 목표",
    hint: "오늘 수업이 끝났을 때 회원에게 어떤 경험이 남기를 바라나요?",
    section: "goal",
  },
  {
    key: "strategy",
    label: "전략",
    hint: "목표에 다가가기 위한 접근 방향",
    section: "strategy",
  },
] as const;
export type PlanFieldKey = (typeof PLAN_FIELDS)[number]["key"];

/** 회고 입력칸 (PRD REF-01). 짧은 질문부터 */
export const REFLECTION_FIELDS = [
  { key: "member_response", label: "회원 반응", hint: "회원이 직접 말한 느낌이나 반응" },
  { key: "observed_response", label: "관찰한 반응", hint: "강사가 본 움직임·표정·호흡 등" },
  { key: "plan_vs_actual", label: "계획과 달랐던 점", hint: "예상했던 반응과 실제 반응은 어떻게 달랐나요?" },
  { key: "effective_choices", label: "효과적이었던 큐잉·전략" },
  { key: "keep_next_time", label: "다음에 유지할 것", hint: "다음 시간에 유지할 것과 조정할 것을 구분해보세요." },
  { key: "change_next_time", label: "다음에 조정할 것" },
  { key: "check_next_time", label: "다음 수업에서 확인할 것", hint: "다음 수업 설계 화면에 먼저 보여요." },
] as const;
export type ReflectionFieldKey = (typeof REFLECTION_FIELDS)[number]["key"];

export type Reflection = { id: string; session_id: string; updated_at: string } & Record<ReflectionFieldKey, string | null>;
export const REFLECTION_COLUMNS =
  "id, session_id, member_response, observed_response, plan_vs_actual, effective_choices, keep_next_time, change_next_time, check_next_time, updated_at";

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function emptyExercise(): ExerciseDraft {
  return {
    exercise_name: "",
    purpose: "",
    selection_reason: "",
    dosage_note: "",
    cueing_note: "",
    alternative_note: "",
  };
}

export function exerciseToDraft(e: Exercise): ExerciseDraft {
  const d = emptyExercise();
  for (const f of EXERCISE_FIELDS) d[f.key] = e[f.key] ?? "";
  return { id: e.id, ...d };
}

/** 폼에서 JSON으로 받은 운동 목록을 검사한다. */
export function parseExercises(raw: unknown): { ok: true; items: ExerciseDraft[] } | { ok: false; message: string } {
  if (typeof raw !== "string") return { ok: false, message: "운동 목록을 읽지 못했어요." };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, message: "운동 목록을 읽지 못했어요." };
  }
  if (!Array.isArray(data)) return { ok: false, message: "운동 목록을 읽지 못했어요." };
  if (data.length > EXERCISE_MAX) return { ok: false, message: `운동은 ${EXERCISE_MAX}개까지 넣을 수 있어요.` };

  const items: ExerciseDraft[] = [];
  for (const [i, row] of data.entries()) {
    if (!row || typeof row !== "object") return { ok: false, message: "운동 목록을 읽지 못했어요." };
    const r = row as Record<string, unknown>;
    const item = emptyExercise();
    for (const f of EXERCISE_FIELDS) {
      const v = typeof r[f.key] === "string" ? (r[f.key] as string).trim() : "";
      if (v.length > f.max) return { ok: false, message: `${i + 1}번 운동의 ${f.label}은 ${f.max}자 이내로 적어 주세요.` };
      item[f.key] = v;
    }
    const isEmpty = EXERCISE_FIELDS.every((f) => !item[f.key]);
    if (isEmpty) continue; // 아무것도 안 적은 칸은 버린다
    if (!item.exercise_name) return { ok: false, message: `${i + 1}번 운동의 이름을 적어 주세요.` };
    if (typeof r.id === "string" && UUID_RE.test(r.id)) item.id = r.id;
    items.push(item);
  }
  return { ok: true, items };
}

/** 빈 문자열은 null로 */
export function nullIfEmpty(v: string): string | null {
  return v ? v : null;
}
