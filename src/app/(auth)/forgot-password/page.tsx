import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "비밀번호 재설정 | MomFlow Pro" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-h1">비밀번호 재설정</h1>
      <p className="text-body mt-2 text-muted">가입한 이메일로 새 비밀번호를 정할 수 있는 링크를 보내 드려요.</p>
      <div className="mt-7">
        <ResetForm />
      </div>
      <Link href="/login" className="mt-6 flex min-h-11 items-center justify-center text-sub font-medium text-primary-dark">
        로그인으로 돌아가기
      </Link>
    </>
  );
}
