import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { safeAppPath } from "@/lib/site";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인 | MomFlow Pro" };

const NOTICES: Record<string, string> = {
  link_expired: "링크가 만료됐거나 이미 사용됐어요. 초대 메일이라면 운영자에게 다시 보내 달라고 요청하고, 비밀번호 재설정이라면 아래에서 다시 요청해 주세요.",
};

async function LoginFormWithParams({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next, error } = await searchParams;
  return <LoginForm next={safeAppPath(next)} notice={typeof error === "string" ? NOTICES[error] : undefined} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="text-h1">강사 로그인</h1>
      <p className="text-body mt-2 text-muted">초대받은 이메일과 비밀번호로 로그인해 주세요.</p>
      <div className="mt-7">
        <Suspense fallback={<LoginForm />}>
          <LoginFormWithParams searchParams={searchParams} />
        </Suspense>
      </div>
      <div className="mt-8 rounded-box bg-primary-light p-4">
        <p className="text-sub text-primary-dark">
          아직 계정이 없나요? 지금은 초대받은 강사만 가입할 수 있어요.{" "}
          <Link href="/contact?type=beta" className="font-bold underline underline-offset-2">
            베타 참여 신청하기
          </Link>
        </p>
      </div>
    </>
  );
}
