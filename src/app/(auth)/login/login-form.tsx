"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonStyles, Field, FormMessage, inputStyles } from "@/components/ui";
import { login, type AuthFormState } from "../actions";

const initial: AuthFormState = { status: "idle" };

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState(login, initial);

  return (
    <form action={action} className="flex flex-col gap-5">
      {notice && state.status === "idle" && <FormMessage tone="error">{notice}</FormMessage>}
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <input type="hidden" name="next" value={next ?? "/app"} />

      <Field label="이메일" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className={inputStyles}
        />
      </Field>
      <Field label="비밀번호" htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputStyles}
        />
      </Field>

      <button type="submit" disabled={pending} className={buttonStyles.primary}>
        {pending ? "로그인 중…" : "로그인"}
      </button>

      <Link href="/forgot-password" className="flex min-h-11 items-center justify-center text-sub font-medium text-primary-dark">
        비밀번호를 잊으셨나요?
      </Link>
    </form>
  );
}
