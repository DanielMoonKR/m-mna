// 프로그램(programs)·버전(program_versions) 공통 정의. DB 제약과 값이 같아야 한다.
import { EXERCISE_FIELDS, EXERCISE_MAX, emptyExercise, type ExerciseDraft } from "@/lib/sessions";

export type ProgramStatus = "active" | "archived";
export const PROGRAM_STATUS_LABELS: Record<ProgramStatus, string> = {
  active: "사용 중",
  archived: "보관",
};

export const TITLE_MAX = 100;
export const PURPOSE_MAX = 2000;
export const CHANGE_NOTE_MAX = 1000;
export const TAG_MAX = 10;
export const TAG_LENGTH_MAX = 20;

/** 버전에 저장하는 운동 항목 (수업 운동 항목과 같은 칸, id 없음) */
export type ProgramExercise = Omit<ExerciseDraft, "id">;

/** program_versions.content_json 모양. 이름·목적·태그는 그 버전 당시 값을 함께 남긴다 */
export type ProgramContent = {
  exercises: ProgramExercise[];
  title?: string;
  purpose?: string | null;
  audience_tags?: string[];
};

export type Program = {
  id: string;
  title: string;
  purpose: string | null;
  audience_tags: string[];
  status: ProgramStatus;
  created_at: string;
  updated_at: string;
};
export const PROGRAM_COLUMNS = "id, title, purpose, audience_tags, status, created_at, updated_at";

export type ProgramVersion = {
  id: string;
  version_no: number;
  content: ProgramContent;
  change_note: string | null;
  created_at: string;
};

/** "산후, 골반 안정" → ["산후", "골반 안정"] (쉼표 구분, 중복 제거) */
export function parseTags(raw: string): { ok: true; tags: string[] } | { ok: false; message: string } {
  const tags = [...new Set(raw.split(/[,，]/).map((t) => t.trim().replace(/^#/, "")).filter(Boolean))];
  if (tags.length > TAG_MAX) return { ok: false, message: `대상 태그는 ${TAG_MAX}개까지 넣을 수 있어요.` };
  if (tags.some((t) => t.length > TAG_LENGTH_MAX)) return { ok: false, message: `태그 하나는 ${TAG_LENGTH_MAX}자 이내로 적어 주세요.` };
  return { ok: true, tags };
}

/** DB에서 읽은 content_json을 안전하게 화면용으로 바꾼다 (모르는 값은 버림) */
export function readContent(raw: unknown): ProgramContent {
  const list = raw && typeof raw === "object" && Array.isArray((raw as { exercises?: unknown }).exercises)
    ? ((raw as { exercises: unknown[] }).exercises)
    : [];
  const exercises: ProgramExercise[] = [];
  for (const row of list.slice(0, EXERCISE_MAX)) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const item = emptyExercise();
    for (const f of EXERCISE_FIELDS) item[f.key] = typeof r[f.key] === "string" ? (r[f.key] as string).slice(0, f.max) : "";
    if (item.exercise_name) exercises.push(item);
  }
  return { exercises };
}

/** 저장용: 운동 칸만 남기고(id 제외) 당시 이름·목적·태그를 함께 담는다 */
export function toContent(
  items: ExerciseDraft[],
  meta: { title: string; purpose: string | null; audience_tags: string[] },
): ProgramContent {
  return {
    ...meta,
    exercises: items.map((item) => {
      const e = emptyExercise();
      for (const f of EXERCISE_FIELDS) e[f.key] = item[f.key];
      return e;
    }),
  };
}

/** 두 운동 목록이 같은지 (새 버전이 필요한지 판단) */
export function sameExercises(a: ProgramExercise[], b: ProgramExercise[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((x, i) => EXERCISE_FIELDS.every((f) => (x[f.key] ?? "") === (b[i][f.key] ?? "")));
}

/** 시각(timestamptz)을 한국 날짜로: 2026. 12. 18. */
export function koreaDate(value: string): string {
  return new Date(value).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}
