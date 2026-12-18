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
