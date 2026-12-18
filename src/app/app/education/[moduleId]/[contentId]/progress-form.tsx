"use client";

import { useActionState } from "react";
import { buttonStyles, Field, FormMessage, inputStyles } from "@/components/ui";
import { NOTES_MAX, type ProgressStatus } from "@/lib/education";
import type { ProgressState } from "../../actions";

export function ProgressForm({ action, status, defaults, hasTask, members, sessions }: {
  action: (prev: ProgressState, formData: FormData) => Promise<ProgressState>;
  status: ProgressStatus;
  defaults: { notes: string; memberId: string; sessionId: string };
  hasTask: boolean;
  members: { id: string; label: string }[];
  sessions: { id: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as ProgressState);
  const v = state.values ?? defaults;

  return (
    <form key={state.attempt ?? 0} action={formAction} className="flex flex-col gap-5">
      {state.status !== "idle" && <FormMessage tone={state.status === "error" ? "error" : "success"}>{state.message}</FormMessage>}

      <Field label={hasTask ? "적용 과제 메모" : "개인 메모"} htmlFor="notes" optional hint="나만 볼 수 있어요. 회원 이름·건강 정보는 적지 마세요.">
        <textarea id="notes" name="notes" maxLength={NOTES_MAX} rows={5} defaultValue={v.notes} className={`${inputStyles} py-3`} />
      </Field>

      {hasTask && (
        <div className="flex flex-col gap-4">
          <p className="text-sub text-muted">과제를 적용한 회원이나 수업이 있으면 연결해 두세요. 링크만 걸려요.</p>
          <Field label="연결할 회원" htmlFor="memberId" optional>
            <select id="memberId" name="memberId" defaultValue={v.memberId} className={inputStyles}>
              <option value="">연결 안 함</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </Field>
          <Field label="연결할 수업" htmlFor="sessionId" optional>
            <select id="sessionId" name="sessionId" defaultValue={v.sessionId} className={inputStyles}>
              <option value="">연결 안 함</option>
              {sessions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </Field>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {status === "completed" ? (
          <>
            <button type="submit" name="intent" value="save" disabled={pending} className={buttonStyles.primary}>
              {pending ? "저장 중…" : "메모 저장"}
            </button>
            <button type="submit" name="intent" value="reopen" disabled={pending} className={buttonStyles.secondary}>
              다시 진행 중으로
            </button>
          </>
        ) : (
          <>
            <button type="submit" name="intent" value="complete" disabled={pending} className={buttonStyles.primary}>
              {pending ? "저장 중…" : "완료로 표시"}
            </button>
            <button type="submit" name="intent" value="save" disabled={pending} className={buttonStyles.secondary}>
              메모 저장
            </button>
          </>
        )}
      </div>
    </form>
  );
}
