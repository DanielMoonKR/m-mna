"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { isInquiryStatus } from "@/lib/admin";
import { getCurrentExpert } from "@/lib/auth";
import { UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { status: "idle" | "error" | "done"; message?: string };

async function adminOrDeny(next: string) {
  const user = await getCurrentExpert();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (user.role !== "admin" || user.status !== "active") notFound();
  return user;
}

/** 전문가 계정 활성/비활성 (DB 함수가 관리자·본인·다른 관리자 여부를 다시 확인하고 기록) */
export async function setExpertStatus(targetId: string, status: "active" | "inactive"): Promise<ActionState> {
  if (!UUID_RE.test(targetId)) return { status: "error", message: "계정을 찾을 수 없어요." };
  const me = await adminOrDeny("/admin/experts");
  if (me.id === targetId) return { status: "error", message: "내 계정 상태는 여기서 바꿀 수 없어요." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_account_status", { target_id: targetId, new_status: status });
  if (error) {
    console.error("admin_set_account_status failed", error.code);
    return { status: "error", message: error.code === "42501" ? "이 계정의 상태는 바꿀 수 없어요." : "바꾸지 못했어요. 다시 시도해 주세요." };
  }
  revalidatePath("/admin", "layout");
  return { status: "done", message: status === "inactive" ? "비활성으로 바꿨어요. 이 강사는 회원·수업 기능을 쓸 수 없어요." : "다시 활성으로 바꿨어요." };
}

/** 문의 처리 상태 변경 */
export async function setInquiryStatus(inquiryId: string, prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  if (!UUID_RE.test(inquiryId)) return { status: "error", message: "문의를 찾을 수 없어요." };
  await adminOrDeny("/admin/inquiries");
  const status = formData.get("status");
  if (!isInquiryStatus(status)) return { status: "error", message: "상태를 골라 주세요." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("contact_inquiries").update({ status }).eq("id", inquiryId).select("id");
  if (error || !data?.length) {
    console.error("contact_inquiries update failed", error?.code);
    return { status: "error", message: "바꾸지 못했어요. 다시 시도해 주세요." };
  }
  await supabase
    .from("audit_events")
    .insert({ action: "inquiry_status_changed", entity_type: "contact_inquiries", entity_id: inquiryId, metadata_minimal: { status } });
  revalidatePath("/admin", "layout");
  return { status: "done", message: "상태를 바꿨어요." };
}
