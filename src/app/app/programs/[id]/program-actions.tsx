"use client";

import { useActionState, useState } from "react";
import { buttonStyles, FormMessage } from "@/components/ui";
import { copyProgram, deleteProgram, setProgramStatus, type ActionState } from "../actions";

const idle = { status: "idle" } as ActionState;

export function CopyProgramButton({ programId }: { programId: string }) {
  const [state, action, pending] = useActionState(copyProgram.bind(null, programId), idle);
  return (
    <form action={action} className="flex flex-col gap-2">
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <button type="submit" disabled={pending} className={`${buttonStyles.secondary} w-full`}>
        {pending ? "복제 중…" : "복제"}
      </button>
    </form>
  );
}

export function ProgramStatusButton({ programId, archived }: { programId: string; archived: boolean }) {
  const [state, action, pending] = useActionState(
    () => setProgramStatus(programId, archived ? "active" : "archived"),
    idle,
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <button type="submit" disabled={pending} className={`${buttonStyles.secondary} w-full`}>
        {pending ? "바꾸는 중…" : archived ? "다시 사용" : "보관"}
      </button>
    </form>
  );
}

export function DeleteProgramButton({ programId }: { programId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteProgram.bind(null, programId), idle);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center justify-center text-sub font-medium text-caution-dark hover:underline">
        프로그램 삭제
      </button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3 rounded-card border border-sand bg-caution-light p-4">
      <p className="text-sub font-medium text-caution-dark">모든 버전 이력이 함께 지워지고 되돌릴 수 없어요. 이 프로그램으로 만든 수업은 그대로 남아요. 삭제할까요?</p>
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
