"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentExpert } from "@/lib/auth";
import {
  readMemberForm,
  todayInKorea,
  validateMember,
  type MemberFieldError,
  type MemberFormValues,
} from "@/lib/members";
import { createClient } from "@/lib/supabase/server";

export type MemberFormState = {
  status: "idle" | "error";
  message?: string;
  errors?: MemberFieldError;
  values?: MemberFormValues;
  /** 제출 횟수. 폼을 다시 그려 입력값을 되살리는 데 쓴다. */
  attempt?: number;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function activeExpertOrRedirect(next: string) {
  const expert = await getCurrentExpert();
  if (!expert) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (expert.status !== "active") redirect("/app");
  return expert;
}

/**
 * 감사 기록. 회원 이름·건강 정보 등 본문은 넣지 않고 행동과 ID만 남긴다.
 * 기록 실패가 사용자의 저장을 막지는 않는다.
 */
async function audit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  action: string,
  entityId: string,
  metadata: Record<string, string> = {},
) {
  const { error } = await supabase
    .from("audit_events")
    .insert({ action, entity_type: "members", entity_id: entityId, metadata_minimal: metadata });
  if (error) console.error("audit insert failed", action, error.code);
}

const SAVE_FAILED = "저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.";

export async function createMember(prev: MemberFormState, formData: FormData): Promise<MemberFormState> {
  await activeExpertOrRedirect("/app/members/new");
  const values = readMemberForm(formData);
  const result = validateMember(values, todayInKorea());
  if (!result.ok) {
    return { status: "error", message: "입력한 내용을 확인해 주세요.", errors: result.errors, values, attempt: (prev.attempt ?? 0) + 1 };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("members").insert(result.input).select("id").single();
  if (error || !data) {
    console.error("members insert failed", error?.code);
    return { status: "error", message: SAVE_FAILED, values, attempt: (prev.attempt ?? 0) + 1 };
  }

  await audit(supabase, "member_created", data.id);
  revalidatePath("/app", "layout");
  redirect(`/app/members/${data.id}?saved=created`);
}

export async function updateMember(
  memberId: string,
  prev: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  if (!UUID_RE.test(memberId)) redirect("/app/members");
  await activeExpertOrRedirect(`/app/members/${memberId}/edit`);
  const values = readMemberForm(formData);
  const result = validateMember(values, todayInKorea());
  if (!result.ok) {
    return { status: "error", message: "입력한 내용을 확인해 주세요.", errors: result.errors, values, attempt: (prev.attempt ?? 0) + 1 };
  }

  const supabase = await createClient();
  // RLS가 본인 회원만 수정되게 막는다. 남의 회원이면 0건이 수정되어 data가 null이 된다.
  const { data, error } = await supabase
    .from("members")
    .update(result.input)
    .eq("id", memberId)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("members update failed", error.code);
    return { status: "error", message: SAVE_FAILED, values, attempt: (prev.attempt ?? 0) + 1 };
  }
  if (!data) return { status: "error", message: "회원을 찾을 수 없어요. 목록에서 다시 열어 주세요.", values, attempt: (prev.attempt ?? 0) + 1 };

  await audit(supabase, "member_updated", memberId);
  revalidatePath("/app", "layout");
  redirect(`/app/members/${memberId}?saved=updated`);
}

export type MemberActionState = { status: "idle" | "error"; message?: string };

export async function setMemberStatus(
  memberId: string,
  status: "active" | "inactive",
): Promise<MemberActionState> {
  if (!UUID_RE.test(memberId)) redirect("/app/members");
  await activeExpertOrRedirect(`/app/members/${memberId}`);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("members")
    .update({ status })
    .eq("id", memberId)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("members status update failed", error.code);
    return { status: "error", message: "상태를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  await audit(supabase, status === "inactive" ? "member_deactivated" : "member_reactivated", memberId);
  revalidatePath("/app", "layout");
  redirect(`/app/members/${memberId}?saved=${status === "inactive" ? "deactivated" : "reactivated"}`);
}

export async function deleteMember(
  memberId: string,
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  if (!UUID_RE.test(memberId)) redirect("/app/members");
  await activeExpertOrRedirect(`/app/members/${memberId}`);
  if (formData.get("confirm") !== "delete") {
    return { status: "error", message: "삭제를 확인해 주세요." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("members").delete().eq("id", memberId).select("id");
  if (error || !data || data.length === 0) {
    if (error) console.error("members delete failed", error.code);
    return { status: "error", message: "삭제하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  await audit(supabase, "member_deleted", memberId);
  revalidatePath("/app", "layout");
  redirect("/app/members?deleted=1");
}
