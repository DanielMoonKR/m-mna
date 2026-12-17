import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// 초대·비밀번호 재설정 메일의 링크가 도착하는 주소.
// Supabase 메일 양식에서 링크를 아래처럼 바꿔야 한다 (README '인증 메일 설정' 참고):
//   초대:   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite
//   재설정: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
const NEXT_BY_TYPE: Partial<Record<EmailOtpType, string>> = {
  invite: "/set-password?mode=invite",
  recovery: "/set-password?mode=recovery",
  email: "/app",
  signup: "/app",
  email_change: "/app",
};

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;
  const next = type ? NEXT_BY_TYPE[type] : undefined;

  if (tokenHash && type && next) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(new URL(next, request.url));
    }
  }

  // 토큰이 담긴 주소를 남기지 않고 안내 화면으로 보낸다.
  return NextResponse.redirect(new URL("/login?error=link_expired", request.url));
}
