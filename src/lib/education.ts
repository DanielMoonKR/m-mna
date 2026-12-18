// 교육(education_*) 공통 정의. DB enum·제약과 값이 같아야 한다.

export type ContentType = "article" | "video" | "file" | "task";
export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  article: "읽기",
  video: "영상",
  file: "자료",
  task: "적용 과제",
};

export type ProgressStatus = "not_started" | "in_progress" | "completed";
export const PROGRESS_LABELS: Record<ProgressStatus, string> = {
  not_started: "시작 전",
  in_progress: "진행 중",
  completed: "완료",
};

export const NOTES_MAX = 4000;

export type EducationModule = {
  id: string;
  title: string;
  summary: string | null;
  objectives: string | null;
  audience: string | null;
  sort_order: number;
};
export const MODULE_COLUMNS = "id, title, summary, objectives, audience, sort_order";

export type EducationContent = {
  id: string;
  module_id: string;
  title: string;
  content_type: ContentType;
  body_or_url: string | null;
  key_questions: string | null;
  practice_task: string | null;
  sort_order: number;
};
export const CONTENT_COLUMNS = "id, module_id, title, content_type, body_or_url, key_questions, practice_task, sort_order";

export type Progress = {
  id: string;
  content_id: string;
  status: ProgressStatus;
  notes: string | null;
  completed_at: string | null;
  linked_member_id: string | null;
  linked_session_id: string | null;
  updated_at: string;
};
export const PROGRESS_COLUMNS = "id, content_id, status, notes, completed_at, linked_member_id, linked_session_id, updated_at";

/**
 * 유튜브 주소에서 영상 ID를 꺼낸다. 유튜브가 아니면 null.
 * 지원: youtube.com/watch?v=, youtu.be/, youtube.com/embed/, youtube.com/shorts/, youtube.com/live/
 * (일부공개 영상도 같은 주소 형식으로 삽입된다. 비공개 영상은 삽입 불가)
 */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = u.pathname.match(/^\/(embed|shorts|live)\/([^/]+)/);
      id = m?.[2] ?? null;
    }
  }
  return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
}

/** 안전한 외부 링크(https)만 허용 */
export function safeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** 모듈 진행률 요약 */
export function moduleProgress(contents: Pick<EducationContent, "id">[], progress: Map<string, Progress>) {
  const total = contents.length;
  const completed = contents.filter((c) => progress.get(c.id)?.status === "completed").length;
  const started = contents.some((c) => progress.get(c.id) && progress.get(c.id)!.status !== "not_started");
  const status: ProgressStatus = total > 0 && completed === total ? "completed" : started ? "in_progress" : "not_started";
  return { total, completed, status };
}
