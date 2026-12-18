"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonStyles, Checkbox, Field, FormMessage, inputStyles } from "@/components/ui";
import { PASSWORD_MIN } from "@/lib/site";
import { setPassword, type AuthFormState } from "../actions";

const initial: AuthFormState = { status: "idle" };

export function SetPasswordForm({ mode }: { mode: "invite" | "recovery" }) {
  const [state, action, pending] = useActionState(setPassword, initial);

  return (
    <form action={action} className="flex flex-col gap-5">
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <input type="hidden" name="mode" value={mode} />

      <Field label="새 비밀번호" htmlFor="password" hint={`영문과 숫자를 섞어 ${PASSWORD_MIN}자 이상`}>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={PASSWORD_MIN} required className={inputStyles} />
      </Field>
      <Field label="새 비밀번호 확인" htmlFor="confirm">
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={PASSWORD_MIN} required className={inputStyles} />
      </Field>

      {mode === "invite" && (
        <div className="rounded-box border border-sand bg-surface p-4">
          <Checkbox id="terms" name="terms">
            <Link href="/terms" target="_blank" className="font-bold underline underline-offset-2">이용약관</Link>에 동의해요 (필수)
          </Checkbox>
          <Checkbox id="privacy" name="privacy">
            <Link href="/privacy" target="_blank" className="font-bold underline underline-offset-2">개인정보 처리방침</Link>에 동의해요 (필수)
          </Checkbox>
        </div>
      )}

      <button type="submit" disabled={pending} className={buttonStyles.primary}>
        {pending ? "저장 중…" : mode === "invite" ? "가입 완료하기" : "비밀번호 바꾸기"}
      </button>
    </form>
  );
}
