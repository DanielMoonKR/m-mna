"use client";

import { useActionState } from "react";
import { buttonStyles, ButtonLink, Checkbox, Field, FormMessage, inputStyles } from "@/components/ui";
import { createSession, type FormState } from "../actions";

export function NewSessionForm({ members, defaultMemberId, today }: {
  members: { id: string; label: string }[];
  defaultMemberId: string;
  today: string;
}) {
  const [state, action, pending] = useActionState(createSession, { status: "idle" } as FormState);
  const v = state.values ?? { memberId: defaultMemberId, sessionDate: today, copyPrevious: "" };
  const e = state.errors ?? {};

  return (
    <form key={state.attempt ?? 0} action={action} className="flex flex-col gap-6" noValidate>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Field label="회원" htmlFor="memberId" error={e.memberId}>
        <select id="memberId" name="memberId" required defaultValue={v.memberId} className={inputStyles}>
          <option value="" disabled>회원을 골라 주세요</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </Field>
      <Field label="수업 날짜" htmlFor="sessionDate" error={e.sessionDate}>
        <input id="sessionDate" name="sessionDate" type="date" required defaultValue={v.sessionDate} className={inputStyles} />
      </Field>
      <Checkbox id="copyPrevious" name="copyPrevious" defaultChecked={v.copyPrevious === "on"}>
        지난 수업의 운동 목록 불러오기 (제외한 운동은 빼고 가져와요)
      </Checkbox>
      <div className="flex flex-col gap-3">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "만드는 중…" : "수업 설계 시작"}
        </button>
        <ButtonLink href="/app/sessions" variant="secondary">취소</ButtonLink>
      </div>
    </form>
  );
}
