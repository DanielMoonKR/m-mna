import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonStyles, FormMessage } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { SetPasswordForm } from "./set-password-form";

export const metadata: Metadata = { title: "비밀번호 정하기 | MomFlow Pro" };

// 초대 메일·재설정 메일의 링크(/auth/confirm)를 거쳐 로그인된 상태로 들어온다.
async function SetPasswordContent({ searchParams }: { searchParams: PageProps<"/set-password">["searchParams"] }) {
  const { mode: rawMode } = await searchParams;
  const mode = rawMode === "invite" ? "invite" : "recovery";

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : null;

  if (!data?.claims?.sub) {
    return (
      <>
        <h1 className="text-h1">링크가 만료됐어요</h1>
        <div className="mt-6">
          <FormMessage tone="error">
            메일의 링크는 한 번만, 정해진 시간 안에만 쓸 수 있어요. 초대 메일이라면 운영자에게 다시 보내 달라고
            요청해 주세요.
          </FormMessage>
        </div>
        <Link href="/forgot-password" className={`${buttonStyles.secondary} mt-6`}>
          비밀번호 재설정 다시 요청하기
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-h1">{mode === "invite" ? "환영해요! 비밀번호를 정해 주세요" : "새 비밀번호 정하기"}</h1>
      {email && <p className="text-body mt-2 text-muted">{email}</p>}
      <div className="mt-7">
        <SetPasswordForm mode={mode} />
      </div>
    </>
  );
}

export default function SetPasswordPage({ searchParams }: PageProps<"/set-password">) {
  return (
    <Suspense fallback={<p className="text-body text-muted">확인하는 중…</p>}>
      <SetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}
