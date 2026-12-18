// 회원(members) 공통 정의: 선택지, 표시 문구, 입력값 검사.
// DB 제약(supabase/migrations)과 값이 같아야 한다.
import { CONSENT_METHOD_LABELS, POSTPARTUM_MONTH_MAX } from "@/lib/privacy";

export const MEMBER_STAGES = ["prenatal", "postpartum", "other"] as const;
export type MemberStage = (typeof MEMBER_STAGES)[number];

export const STAGE_LABELS: Record<MemberStage, string> = {
  prenatal: "산전",
  postpartum: "산후",
  other: "기타",
};

export type ConsentMethod = keyof typeof CONSENT_METHOD_LABELS;
export const CONSENT_METHODS = Object.keys(CONSENT_METHOD_LABELS) as ConsentMethod[];

export const PREGNANCY_WEEK_MAX = 42;
export const TEXT_MAX = 2000;
export const NAME_MAX = 50;

/** 목록 필터. 기본은 활성 회원 전체 */
export const MEMBER_FILTERS = [
  { value: "active", label: "전체" },
  { value: "prenatal", label: "산전" },
  { value: "postpartum", label: "산후" },
  { value: "inactive", label: "비활성" },
] as const;
export type MemberFilter = (typeof MEMBER_FILTERS)[number]["value"];

export type Member = {
  id: string;
  display_name_or_code: string;
  stage: MemberStage;
  pregnancy_week: number | null;
  postpartum_month: number | null;
  goals: string | null;
  exercise_history: string | null;
  member_reported_notes: string | null;
  coach_notes: string | null;
  status: "active" | "inactive";
  general_consent_given: boolean;
  general_consent_date: string;
  general_consent_method: ConsentMethod;
  health_consent_given: boolean;
  health_consent_date: string;
  health_consent_method: ConsentMethod;
  last_session_date: string | null;
  deletion_scheduled_on: string | null;
  created_at: string;
  updated_at: string;
};

export const MEMBER_COLUMNS =
  "id, display_name_or_code, stage, pregnancy_week, postpartum_month, goals, exercise_history, member_reported_notes, coach_notes, status, general_consent_given, general_consent_date, general_consent_method, health_consent_given, health_consent_date, health_consent_method, last_session_date, deletion_scheduled_on, created_at, updated_at";

/** "산전 24주", "산후 8개월", "산후", "기타" */
export function stageText(m: Pick<Member, "stage" | "pregnancy_week" | "postpartum_month">): string {
  if (m.stage === "prenatal" && m.pregnancy_week != null) return `산전 ${m.pregnancy_week}주`;
  if (m.stage === "postpartum" && m.postpartum_month != null) {
    return m.postpartum_month === 0 ? "산후 1개월 미만" : `산후 ${m.postpartum_month}개월`;
  }
  return STAGE_LABELS[m.stage];
}

/** 한국 시간 기준 오늘 날짜 (YYYY-MM-DD) */
export function todayInKorea(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(now);
}

/** "2026-12-18" → "2026년 12월 18일" */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

/** 검색어를 ilike 패턴에 안전하게 넣는다 (%, _, \ 이스케이프) */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

// ---------------------------------------------------------------------
// 입력값 검사 (서버 액션에서 사용)
// ---------------------------------------------------------------------

export type MemberFormValues = {
  displayName: string;
  stage: string;
  pregnancyWeek: string;
  postpartumMonth: string;
  goals: string;
  exerciseHistory: string;
  memberNotes: string;
  coachNotes: string;
  generalConsent: boolean;
  generalConsentDate: string;
  generalConsentMethod: string;
  healthConsent: boolean;
  healthConsentDate: string;
  healthConsentMethod: string;
};

export type MemberFieldError = Partial<Record<keyof MemberFormValues, string>>;

/** DB에 저장할 값 (insert/update 공통) */
export type MemberInput = {
  display_name_or_code: string;
  stage: MemberStage;
  pregnancy_week: number | null;
  postpartum_month: number | null;
  goals: string | null;
  exercise_history: string | null;
  member_reported_notes: string | null;
  coach_notes: string | null;
  general_consent_given: true;
  general_consent_date: string;
  general_consent_method: ConsentMethod;
  health_consent_given: true;
  health_consent_date: string;
  health_consent_method: ConsentMethod;
};

export function readMemberForm(formData: FormData): MemberFormValues {
  const s = (k: string) => String(formData.get(k) ?? "").trim();
  return {
    displayName: s("displayName"),
    stage: s("stage"),
    pregnancyWeek: s("pregnancyWeek"),
    postpartumMonth: s("postpartumMonth"),
    goals: s("goals"),
    exerciseHistory: s("exerciseHistory"),
    memberNotes: s("memberNotes"),
    coachNotes: s("coachNotes"),
    generalConsent: formData.get("generalConsent") === "on",
    generalConsentDate: s("generalConsentDate"),
    generalConsentMethod: s("generalConsentMethod"),
    healthConsent: formData.get("healthConsent") === "on",
    healthConsentDate: s("healthConsentDate"),
    healthConsentMethod: s("healthConsentMethod"),
  };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function optionalInt(v: string, min: number, max: number): number | null | "invalid" {
  if (!v) return null;
  if (!/^\d+$/.test(v)) return "invalid";
  const n = Number(v);
  return n >= min && n <= max ? n : "invalid";
}

export function validateMember(
  v: MemberFormValues,
  today: string,
): { ok: true; input: MemberInput } | { ok: false; errors: MemberFieldError } {
  const errors: MemberFieldError = {};

  if (!v.displayName) errors.displayName = "표시명이나 회원 코드를 적어 주세요.";
  else if (v.displayName.length > NAME_MAX) errors.displayName = `${NAME_MAX}자 이내로 적어 주세요.`;

  const stage = (MEMBER_STAGES as readonly string[]).includes(v.stage) ? (v.stage as MemberStage) : null;
  if (!stage) errors.stage = "단계를 골라 주세요.";

  let pregnancyWeek: number | null = null;
  let postpartumMonth: number | null = null;
  if (stage === "prenatal") {
    const n = optionalInt(v.pregnancyWeek, 1, PREGNANCY_WEEK_MAX);
    if (n === "invalid") errors.pregnancyWeek = `1~${PREGNANCY_WEEK_MAX} 사이 숫자로 적어 주세요.`;
    else pregnancyWeek = n;
  }
  if (stage === "postpartum") {
    const n = optionalInt(v.postpartumMonth, 0, POSTPARTUM_MONTH_MAX);
    if (n === "invalid") errors.postpartumMonth = `0~${POSTPARTUM_MONTH_MAX} 사이 숫자로 적어 주세요.`;
    else postpartumMonth = n;
  }

  const texts = [
    ["goals", v.goals],
    ["exerciseHistory", v.exerciseHistory],
    ["memberNotes", v.memberNotes],
    ["coachNotes", v.coachNotes],
  ] as const;
  for (const [key, value] of texts) {
    if (value.length > TEXT_MAX) errors[key] = `${TEXT_MAX.toLocaleString()}자 이내로 적어 주세요.`;
  }

  const consent = (given: boolean, date: string, method: string, prefix: "general" | "health") => {
    const label = prefix === "general" ? "개인정보" : "건강정보";
    if (!given) errors[`${prefix}Consent`] = `회원에게 ${label} 동의를 받아야 저장할 수 있어요.`;
    if (!date) errors[`${prefix}ConsentDate`] = "동의받은 날짜를 적어 주세요.";
    else if (!isValidDate(date)) errors[`${prefix}ConsentDate`] = "날짜 형식을 확인해 주세요.";
    else if (date > today) errors[`${prefix}ConsentDate`] = "오늘 이후 날짜는 쓸 수 없어요.";
    if (!(CONSENT_METHODS as string[]).includes(method)) errors[`${prefix}ConsentMethod`] = "동의받은 방식을 골라 주세요.";
  };
  consent(v.generalConsent, v.generalConsentDate, v.generalConsentMethod, "general");
  consent(v.healthConsent, v.healthConsentDate, v.healthConsentMethod, "health");

  if (Object.keys(errors).length > 0 || !stage) return { ok: false, errors };

  return {
    ok: true,
    input: {
      display_name_or_code: v.displayName,
      stage,
      pregnancy_week: pregnancyWeek,
      postpartum_month: postpartumMonth,
      goals: v.goals || null,
      exercise_history: v.exerciseHistory || null,
      member_reported_notes: v.memberNotes || null,
      coach_notes: v.coachNotes || null,
      general_consent_given: true,
      general_consent_date: v.generalConsentDate,
      general_consent_method: v.generalConsentMethod as ConsentMethod,
      health_consent_given: true,
      health_consent_date: v.healthConsentDate,
      health_consent_method: v.healthConsentMethod as ConsentMethod,
    },
  };
}

/** 저장된 회원을 폼 기본값으로 */
export function memberToFormValues(m: Member): MemberFormValues {
  return {
    displayName: m.display_name_or_code,
    stage: m.stage,
    pregnancyWeek: m.pregnancy_week?.toString() ?? "",
    postpartumMonth: m.postpartum_month?.toString() ?? "",
    goals: m.goals ?? "",
    exerciseHistory: m.exercise_history ?? "",
    memberNotes: m.member_reported_notes ?? "",
    coachNotes: m.coach_notes ?? "",
    generalConsent: m.general_consent_given,
    generalConsentDate: m.general_consent_date,
    generalConsentMethod: m.general_consent_method,
    healthConsent: m.health_consent_given,
    healthConsentDate: m.health_consent_date,
    healthConsentMethod: m.health_consent_method,
  };
}
