"use client";

import { useActionState } from "react";
import { buttonStyles, Field, FormMessage, inputStyles } from "@/components/ui";
import { requestPasswordReset, type AuthFormState } from "../actions";

const initial: AuthFormState = { status: "idle" };

export function ResetForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);

  if (state.status === "success") return <FormMessage tone="success">{state.message}</FormMessage>;

  return (
    <form action={action} className="flex flex-col gap-5">
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Field label="가입한 이메일" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email} className={inputStyles} />
      </Field>
      <button type="submit" disabled={pending} className={buttonStyles.primary}>
        {pending ? "보내는 중…" : "재설정 메일 받기"}
      </button>
    </form>
  );
}
