"use client";

import { useActionState, useState } from "react";
import { buttonStyles, FormMessage } from "@/components/ui";
import { deleteSession, type ActionState } from "../actions";

export function DeleteSessionButton({ sessionId }: { sessionId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteSession.bind(null, sessionId), { status: "idle" } as ActionState);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center justify-center text-sub font-medium text-caution-dark hover:underline">
        수업 기록 삭제
      </button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3 rounded-card border border-sand bg-caution-light p-4">
      <p className="text-sub font-medium text-caution-dark">이 수업의 설계·운동·회고가 모두 지워지고 되돌릴 수 없어요. 삭제할까요?</p>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <input type="hidden" name="confirm" value="delete" />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setOpen(false)} className={buttonStyles.secondary}>취소</button>
        <button type="submit" disabled={pending} className={`${buttonStyles.secondary} border-caution-dark text-caution-dark`}>
          {pending ? "삭제 중…" : "삭제"}
        </button>
      </div>
    </form>
  );
}
