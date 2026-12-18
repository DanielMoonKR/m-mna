// 관리자 화면 공통 정의
import type { ContentType } from "@/lib/education";

export type PublishStatus = "draft" | "published" | "hidden";
export const PUBLISH_LABELS: Record<PublishStatus, string> = {
  draft: "초안",
  published: "게시",
  hidden: "비공개",
};
export const PUBLISH_OPTIONS = Object.entries(PUBLISH_LABELS) as [PublishStatus, string][];
export function isPublishStatus(v: unknown): v is PublishStatus {
  return v === "draft" || v === "published" || v === "hidden";
}

export const CONTENT_TYPES: ContentType[] = ["article", "video", "file", "task"];
export function isContentType(v: unknown): v is ContentType {
  return typeof v === "string" && (CONTENT_TYPES as string[]).includes(v);
}

/** DB check 제약과 같은 길이 상한 */
export const MODULE_LIMITS = { title: 200, summary: 2000, objectives: 2000, audience: 500 } as const;
export const CONTENT_LIMITS = { title: 200, body_or_url: 20000, key_questions: 2000, practice_task: 2000 } as const;

export type InquiryStatus = "new" | "in_progress" | "closed";
export const INQUIRY_LABELS: Record<InquiryStatus, string> = {
  new: "새 문의",
  in_progress: "처리 중",
  closed: "답변 완료",
};
export function isInquiryStatus(v: unknown): v is InquiryStatus {
  return v === "new" || v === "in_progress" || v === "closed";
}

/**
 * PRD 13장 분석 이벤트 ↔ audit_events.action. 감사 기록을 지표로 함께 쓴다
 * (건강 정보·메모는 기록에 없고 행동 이름과 ID만 있음).
 */
export const METRIC_EVENTS = [
  { key: "signup_completed", label: "가입 완료", actions: ["terms_agreed"] },
  { key: "onboarding_completed", label: "온보딩 완료", actions: ["onboarding_completed"] },
  { key: "member_created", label: "회원 등록", actions: ["member_created"] },
  { key: "session_plan_created", label: "수업 설계", actions: ["session_plan_created", "session_created_from_program"] },
  { key: "session_completed", label: "수업 완료", actions: ["session_completed"] },
  { key: "reflection_created", label: "회고 작성", actions: ["reflection_created"] },
  { key: "education_started", label: "교육 시작", actions: ["education_started"] },
  { key: "education_completed", label: "교육 완료", actions: ["education_completed"] },
  { key: "program_saved", label: "프로그램 저장", actions: ["program_created", "program_version_added", "program_copied"] },
] as const;

/** n일 전 시각(ISO). 화면 컴포넌트 밖에서 계산한다 */
export function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}
