"use server";

import { createClient } from "@/lib/supabase/server";
import { INQUIRY_TYPES } from "@/lib/site";

export type ContactState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Partial<Record<"name" | "email" | "type" | "message" | "consent", string>>;
  values?: { name: string; email: string; type: string; message: string };
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function submitInquiry(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // 스팸 방지용 숨은 칸. 사람이 채울 일이 없으므로 값이 있으면 저장하지 않고 성공처럼 응답한다.
  if (String(formData.get("website") ?? "").trim()) {
    return { status: "success", message: "문의가 접수됐어요." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const type = String(formData.get("type") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  const consent = formData.get("consent") === "on";
  const values = { name, email, type, message };

  const errors: ContactState["errors"] = {};
  if (name.length > 50) errors.name = "이름은 50자 이내로 적어 주세요.";
  if (!email) errors.email = "답변 받을 이메일을 적어 주세요.";
  else if (email.length > 254 || !EMAIL_RE.test(email)) errors.email = "이메일 형식을 확인해 주세요.";
  const typeLabel = INQUIRY_TYPES.find((t) => t.value === type)?.label;
  if (!typeLabel) errors.type = "문의 유형을 골라 주세요.";
  if (!message) errors.message = "문의 내용을 적어 주세요.";
  else if (message.length > 4000) errors.message = "내용은 4,000자 이내로 적어 주세요.";
  if (!consent) errors.consent = "개인정보 수집·이용에 동의해야 문의를 보낼 수 있어요.";

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "입력한 내용을 확인해 주세요.", errors, values };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("contact_inquiries").insert({
    // DB에서 이름은 필수라, 비워 두면 '이름 없음'으로 저장한다.
    name: name || "이름 없음",
    email,
    inquiry_type: typeLabel,
    message,
    privacy_consent: true,
  });

  if (error) {
    console.error("contact_inquiries insert failed", error.code);
    return {
      status: "error",
      message: "문의를 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
      values,
    };
  }

  return { status: "success", message: "문의가 접수됐어요. 남겨 주신 이메일로 답변드릴게요." };
}
