"use client";

import { useActionState, useState } from "react";
import { buttonStyles, ButtonLink, Checkbox, Field, FormMessage, inputStyles } from "@/components/ui";
import { createSession, type FormState } from "../actions";

export function NewSessionForm({ members, defaultMemberId, programs, defaultProgramId, today }: {
  members: { id: string; label: string }[];
  defaultMemberId: string;
  programs: { id: string; title: string }[];
  defaultProgramId: string;
  today: string;
}) {
  const [state, action, pending] = useActionState(createSession, { status: "idle" } as FormState);
  const v = state.values ?? { memberId: defaultMemberId, sessionDate: today, copyPrevious: "", programId: defaultProgramId };
  const [programId, setProgramId] = useState(v.programId ?? "");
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
      {programs.length > 0 && (
        <Field label="프로그램으로 시작" htmlFor="programId" optional error={e.programId} hint="고르면 프로그램의 운동 순서가 채워져요. 설계 화면에서 회원에 맞게 고칠 수 있어요.">
          <select id="programId" name="programId" value={programId} onChange={(ev) => setProgramId(ev.target.value)} className={inputStyles}>
            <option value="">프로그램 없이 시작</option>
            {programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </Field>
      )}
      {!programId && (
        <Checkbox id="copyPrevious" name="copyPrevious" defaultChecked={v.copyPrevious === "on"}>
          지난 수업의 운동 목록 불러오기 (제외한 운동은 빼고 가져와요)
        </Checkbox>
      )}
      <div className="flex flex-col gap-3">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "만드는 중…" : "수업 설계 시작"}
        </button>
        <ButtonLink href="/app/sessions" variant="secondary">취소</ButtonLink>
      </div>
    </form>
  );
}
