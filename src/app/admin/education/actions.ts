"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import {
  CONTENT_LIMITS,
  isContentType,
  isPublishStatus,
  MODULE_LIMITS,
} from "@/lib/admin";
import { getCurrentExpert } from "@/lib/auth";
import { safeHttpsUrl, youtubeId } from "@/lib/education";
import { nullIfEmpty, UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  status: "idle" | "error";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  attempt?: number;
};
export type ActionState = { status: "idle" | "error"; message?: string };

type Supabase = Awaited<ReturnType<typeof createClient>>;
const SAVE_FAILED = "저장하지 못했어요. 다시 시도해 주세요.";

function err(prev: FormState, message: string, extra: Partial<FormState> = {}): FormState {
  return { status: "error", message, attempt: (prev.attempt ?? 0) + 1, ...extra };
}

/** 서버 액션에서도 관리자 확인 (DB RLS가 최종 방어) */
async function adminOrDeny() {
  const user = await getCurrentExpert();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin" || user.status !== "active") notFound();
  return user;
}

async function audit(supabase: Supabase, action: string, entityType: string, entityId: string, meta: Record<string, string> = {}) {
  const { error } = await supabase
    .from("audit_events")
    .insert({ action, entity_type: entityType, entity_id: entityId, metadata_minimal: meta });
  if (error) console.error("audit insert failed", action, error.code);
}

function done(path: string): never {
  revalidatePath("/admin", "layout");
  revalidatePath("/app/education", "layout");
  revalidatePath("/education");
  redirect(path);
}

function readFields<K extends string>(formData: FormData, limits: Record<K, number>) {
  const values = {} as Record<K, string>;
  const errors: Record<string, string> = {};
  for (const key of Object.keys(limits) as K[]) {
    const v = String(formData.get(key) ?? "").trim();
    values[key] = v;
    if (v.length > limits[key]) errors[key] = `${limits[key].toLocaleString()}자 이내로 적어 주세요.`;
  }
  return { values, errors };
}

// ---------------------------------------------------------------------
// 모듈 저장
// ---------------------------------------------------------------------
export async function saveModule(moduleId: string | null, prev: FormState, formData: FormData): Promise<FormState> {
  if (moduleId !== null && !UUID_RE.test(moduleId)) redirect("/admin/education");
  await adminOrDeny();
  const { values, errors } = readFields(formData, MODULE_LIMITS);
  const status = String(formData.get("publish_status") ?? "draft");
  const sortRaw = String(formData.get("sort_order") ?? "0").trim();
  const all: Record<string, string> = { ...values, publish_status: status, sort_order: sortRaw };
  if (!values.title) errors.title = "제목을 적어 주세요.";
  if (!isPublishStatus(status)) errors.publish_status = "게시 상태를 골라 주세요.";
  const sort = Number(sortRaw || "0");
  if (!Number.isInteger(sort) || sort < 0 || sort > 9999) errors.sort_order = "0~9999 사이 숫자로 적어 주세요.";
  if (Object.keys(errors).length > 0) return err(prev, "입력한 내용을 확인해 주세요.", { errors, values: all });

  const row = {
    title: values.title,
    summary: nullIfEmpty(values.summary),
    objectives: nullIfEmpty(values.objectives),
    audience: nullIfEmpty(values.audience),
    publish_status: status,
    sort_order: sort,
  };
  const supabase = await createClient();
  if (moduleId === null) {
    const { data, error } = await supabase.from("education_modules").insert(row).select("id").single();
    if (error || !data) {
      console.error("education_modules insert failed", error?.code);
      return err(prev, SAVE_FAILED, { values: all });
    }
    await audit(supabase, "education_module_created", "education_modules", data.id, { status });
    done(`/admin/education/${data.id}?saved=created`);
  }
  const { data, error } = await supabase.from("education_modules").update(row).eq("id", moduleId).select("id");
  if (error || !data?.length) {
    console.error("education_modules update failed", error?.code);
    return err(prev, SAVE_FAILED, { values: all });
  }
  await audit(supabase, "education_module_updated", "education_modules", moduleId, { status });
  done(`/admin/education/${moduleId}?saved=module`);
}

// ---------------------------------------------------------------------
// 콘텐츠 저장
// ---------------------------------------------------------------------
export async function saveContent(moduleId: string, contentId: string | null, prev: FormState, formData: FormData): Promise<FormState> {
  if (!UUID_RE.test(moduleId) || (contentId !== null && !UUID_RE.test(contentId))) redirect("/admin/education");
  await adminOrDeny();
  const { values, errors } = readFields(formData, CONTENT_LIMITS);
  const type = String(formData.get("content_type") ?? "");
  const status = String(formData.get("publish_status") ?? "draft");
  const sortRaw = String(formData.get("sort_order") ?? "0").trim();
  const all: Record<string, string> = { ...values, content_type: type, publish_status: status, sort_order: sortRaw };
  if (!values.title) errors.title = "제목을 적어 주세요.";
  if (!isContentType(type)) errors.content_type = "유형을 골라 주세요.";
  if (!isPublishStatus(status)) errors.publish_status = "게시 상태를 골라 주세요.";
  const sort = Number(sortRaw || "0");
  if (!Number.isInteger(sort) || sort < 0 || sort > 9999) errors.sort_order = "0~9999 사이 숫자로 적어 주세요.";
  // 영상은 유튜브 주소, 자료는 https 주소만 (비우면 '곧 올라와요'로 보임)
  if (type === "video" && values.body_or_url && !youtubeId(values.body_or_url)) {
    errors.body_or_url = "유튜브 영상 주소를 넣어 주세요. (youtube.com 또는 youtu.be)";
  }
  if (type === "file" && values.body_or_url && !safeHttpsUrl(values.body_or_url)) {
    errors.body_or_url = "https로 시작하는 자료 주소를 넣어 주세요.";
  }
  if (Object.keys(errors).length > 0) return err(prev, "입력한 내용을 확인해 주세요.", { errors, values: all });

  const row = {
    title: values.title,
    content_type: type,
    body_or_url: nullIfEmpty(values.body_or_url),
    key_questions: nullIfEmpty(values.key_questions),
    practice_task: nullIfEmpty(values.practice_task),
    publish_status: status,
    sort_order: sort,
  };
  const supabase = await createClient();
  if (contentId === null) {
    const { data, error } = await supabase
      .from("education_contents")
      .insert({ ...row, module_id: moduleId })
      .select("id")
      .single();
    if (error || !data) {
      console.error("education_contents insert failed", error?.code);
      return err(prev, error?.code === "23503" ? "모듈을 찾을 수 없어요." : SAVE_FAILED, { values: all });
    }
    await audit(supabase, "education_content_created", "education_contents", data.id, { status });
    done(`/admin/education/${moduleId}?saved=content`);
  }
  const { data, error } = await supabase
    .from("education_contents")
    .update(row)
    .eq("id", contentId)
    .eq("module_id", moduleId)
    .select("id");
  if (error || !data?.length) {
    console.error("education_contents update failed", error?.code);
    return err(prev, SAVE_FAILED, { values: all });
  }
  await audit(supabase, "education_content_updated", "education_contents", contentId, { status });
  done(`/admin/education/${moduleId}?saved=content`);
}

// ---------------------------------------------------------------------
// 삭제: 게시 중인 것은 먼저 비공개로 바꾼 뒤에만 지울 수 있다
// ---------------------------------------------------------------------
export async function deleteModule(moduleId: string, prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!UUID_RE.test(moduleId)) redirect("/admin/education");
  await adminOrDeny();
  void prev;
  if (formData.get("confirm") !== "delete") return { status: "error", message: "삭제를 확인해 주세요." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("education_modules")
    .delete()
    .eq("id", moduleId)
    .neq("publish_status", "published")
    .select("id");
  if (error) {
    console.error("education_modules delete failed", error.code);
    return { status: "error", message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  if (!data?.length) return { status: "error", message: "게시 중인 모듈은 지울 수 없어요. 먼저 비공개로 바꿔 주세요." };
  await audit(supabase, "education_module_deleted", "education_modules", moduleId);
  done("/admin/education?saved=deleted");
}

export async function deleteContent(moduleId: string, contentId: string, prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!UUID_RE.test(moduleId) || !UUID_RE.test(contentId)) redirect("/admin/education");
  await adminOrDeny();
  void prev;
  if (formData.get("confirm") !== "delete") return { status: "error", message: "삭제를 확인해 주세요." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("education_contents")
    .delete()
    .eq("id", contentId)
    .eq("module_id", moduleId)
    .neq("publish_status", "published")
    .select("id");
  if (error) {
    console.error("education_contents delete failed", error.code);
    return { status: "error", message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  if (!data?.length) return { status: "error", message: "게시 중인 콘텐츠는 지울 수 없어요. 먼저 비공개로 바꿔 주세요." };
  await audit(supabase, "education_content_deleted", "education_contents", contentId);
  done(`/admin/education/${moduleId}?saved=content_deleted`);
}
