"use server";

import { redirect } from "next/navigation";
import { getCurrentExpert } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DISCIPLINE_OPTIONS, EXPERIENCE_OPTIONS } from "@/lib/site";

export type OnboardingState = {
  status: "idle" | "error";
  message?: string;
  errors?: Partial<Record<"displayName" | "discipline" | "experience", string>>;
};

export async function saveProfile(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const expert = await getCurrentExpert();
  if (!expert) redirect("/login?next=/app/onboarding");

  const displayName = String(formData.get("displayName") ?? "").trim();
  const discipline = String(formData.get("discipline") ?? "");
  const experience = String(formData.get("experience") ?? "");

  const errors: OnboardingState["errors"] = {};
  if (!displayName) errors.displayName = "앱에서 부를 이름을 적어 주세요.";
  else if (displayName.length > 50) errors.displayName = "50자 이내로 적어 주세요.";
  if (!(DISCIPLINE_OPTIONS as readonly string[]).includes(discipline)) errors.discipline = "지도 분야를 골라 주세요.";
  if (!(EXPERIENCE_OPTIONS as readonly string[]).includes(experience)) errors.experience = "경력을 골라 주세요.";
  if (Object.keys(errors).length > 0) return { status: "error", message: "입력한 내용을 확인해 주세요.", errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName, discipline, experience_band: experience })
    .eq("id", expert.id);
  if (error) {
    console.error("profile update failed", error.code);
    return { status: "error", message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  // 분석 이벤트 onboarding_completed (PRD 13장): 처음 마칠 때 한 번만. 프로필 내용은 넣지 않는다
  if (!expert.onboarded) {
    const { error: auditError } = await supabase
      .from("audit_events")
      .insert({ action: "onboarding_completed", entity_type: "profiles", entity_id: expert.id, metadata_minimal: {} });
    if (auditError) console.error("onboarding audit insert failed", auditError.code);
  }

  redirect("/app");
}
