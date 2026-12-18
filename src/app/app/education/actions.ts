"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentExpert } from "@/lib/auth";
import { NOTES_MAX } from "@/lib/education";
import { UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export type ProgressState = {
  status: "idle" | "error" | "success";
  message?: string;
  values?: { notes: string; memberId: string; sessionId: string };
  attempt?: number;
};

/**
 * 교육 진도·개인 메모·적용 과제 연결 저장.
 * intent: save(메모 저장, 진행 중으로) / complete(완료) / reopen(다시 진행 중으로)
 */
export async function saveProgress(contentId: string, prev: ProgressState, formData: FormData): Promise<ProgressState> {
  if (!UUID_RE.test(contentId)) redirect("/app/education");
  const expert = await getCurrentExpert();
  if (!expert) redirect("/login?next=/app/education");
  if (expert.status !== "active") redirect("/app");

  const notes = String(formData.get("notes") ?? "").trim();
  const memberId = String(formData.get("memberId") ?? "");
  const sessionId = String(formData.get("sessionId") ?? "");
  const intent = String(formData.get("intent") ?? "save");
  const values = { notes, memberId, sessionId };
  const attempt = (prev.attempt ?? 0) + 1;
  const fail = (message: string): ProgressState => ({ status: "error", message, values, attempt });

  if (notes.length > NOTES_MAX) return fail(`메모는 ${NOTES_MAX.toLocaleString()}자 이내로 적어 주세요.`);
  if (memberId && !UUID_RE.test(memberId)) return fail("회원을 다시 골라 주세요.");
  if (sessionId && !UUID_RE.test(sessionId)) return fail("수업을 다시 골라 주세요.");

  const supabase = await createClient();
  // 게시된 콘텐츠인지 확인 (RLS가 게시본만 보여준다)
  const { data: content, error: cErr } = await supabase
    .from("education_contents")
    .select("id, module_id")
    .eq("id", contentId)
    .maybeSingle();
  if (cErr) return fail("저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
  if (!content) return fail("교육 콘텐츠를 찾을 수 없어요.");

  const { data: existing } = await supabase
    .from("education_progress")
    .select("id, status")
    .eq("content_id", contentId)
    .maybeSingle();

  const completed = intent === "complete" || (intent === "save" && existing?.status === "completed");
  const row = {
    notes: notes || null,
    linked_member_id: memberId || null,
    linked_session_id: sessionId || null,
    status: completed ? "completed" : "in_progress",
    completed_at: completed ? new Date().toISOString() : null,
  };
  // 이미 완료한 콘텐츠의 메모만 고칠 때는 완료 시각을 유지한다
  if (intent === "save" && existing?.status === "completed") delete (row as Partial<typeof row>).completed_at;

  const { error } = existing
    ? await supabase.from("education_progress").update(row).eq("id", existing.id)
    : await supabase.from("education_progress").insert({ ...row, content_id: contentId });
  if (error) {
    console.error("education_progress save failed", error.code);
    // 23503: 남의 회원·수업을 연결하려 한 경우(외래키)
    return fail(error.code === "23503" ? "연결할 회원이나 수업을 찾을 수 없어요." : "저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
  }

  const action = !existing ? "education_started" : intent === "complete" && existing.status !== "completed" ? "education_completed" : null;
  if (action) {
    const { error: aErr } = await supabase
      .from("audit_events")
      .insert({ action, entity_type: "education_contents", entity_id: contentId, metadata_minimal: {} });
    if (aErr) console.error("audit insert failed", action, aErr.code);
    if (intent === "complete" && !existing) {
      await supabase
        .from("audit_events")
        .insert({ action: "education_completed", entity_type: "education_contents", entity_id: contentId, metadata_minimal: {} });
    }
  }

  revalidatePath("/app", "layout");
  const message =
    intent === "complete" ? "완료로 표시했어요." : intent === "reopen" ? "다시 진행 중으로 바꿨어요." : "저장했어요.";
  return { status: "success", message, values, attempt };
}
