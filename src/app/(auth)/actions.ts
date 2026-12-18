"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { PASSWORD_MIN, safeAppPath, TERMS_VERSION } from "@/lib/site";

export type AuthFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  email?: string;
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeAppPath(formData.get("next"));

  if (!EMAIL_RE.test(email) || !password) {
    return { status: "error", message: "이메일과 비밀번호를 입력해 주세요.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // 계정 존재 여부를 알려주지 않도록 같은 문구를 쓴다.
    const message =
      error.code === "email_not_confirmed"
        ? "이메일 인증이 아직 끝나지 않았어요. 초대 메일의 링크를 먼저 눌러 주세요."
        : error.status === 429
          ? "시도가 너무 많아요. 잠시 후 다시 시도해 주세요."
          : "이메일 또는 비밀번호가 맞지 않아요.";
    return { status: "error", message, email };
  }

  redirect(next);
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "이메일 형식을 확인해 주세요.", email };
  }

  // Supabase 기본 메일 양식을 그대로 쓰므로, 링크는 /auth/callback으로 토큰을 돌려준다(implicit 방식).
  // PKCE 방식은 요청한 브라우저에서만 열리므로, 휴대폰 메일 앱 등 다른 브라우저에서도 열리도록 이 방식을 쓴다.
  const { url, publishableKey } = getSupabaseEnv();
  const supabase = createSupabaseClient(url, publishableKey, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false },
  });
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback`,
  });
  if (error?.status === 429) {
    return { status: "error", message: "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.", email };
  }

  // 가입 여부를 알려주지 않도록 항상 같은 안내를 보여준다.
  return {
    status: "success",
    message: "가입된 이메일이라면 비밀번호 재설정 메일을 보냈어요. 메일함(스팸함 포함)을 확인해 주세요.",
  };
}

export async function setPassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const mode = formData.get("mode") === "invite" ? "invite" : "recovery";
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < PASSWORD_MIN) {
    return { status: "error", message: `비밀번호는 ${PASSWORD_MIN}자 이상으로 정해 주세요.` };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { status: "error", message: "비밀번호에 영문과 숫자를 함께 넣어 주세요." };
  }
  if (password !== confirm) {
    return { status: "error", message: "두 비밀번호가 서로 달라요." };
  }
  if (mode === "invite" && (formData.get("terms") !== "on" || formData.get("privacy") !== "on")) {
    return { status: "error", message: "이용약관과 개인정보 처리방침에 동의해야 가입할 수 있어요." };
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) {
    return {
      status: "error",
      message: "링크가 만료됐어요. 비밀번호 재설정을 다시 요청하거나 초대 메일을 다시 받아 주세요.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const message =
      error.code === "same_password"
        ? "이전과 다른 비밀번호를 정해 주세요."
        : error.code === "weak_password"
          ? "더 안전한 비밀번호를 정해 주세요."
          : "비밀번호를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
    return { status: "error", message };
  }

  if (mode === "invite") {
    // 약관·개인정보 처리방침 동의 기록 (변경 불가 감사 기록)
    const { error: auditError } = await supabase.from("audit_events").insert({
      actor_id: claimsData.claims.sub,
      action: "terms_agreed",
      entity_type: "profiles",
      entity_id: claimsData.claims.sub,
      metadata_minimal: { terms_version: TERMS_VERSION },
    });
    if (auditError) console.error("terms_agreed audit insert failed", auditError.code);
    redirect("/app/onboarding");
  }

  redirect("/app");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
