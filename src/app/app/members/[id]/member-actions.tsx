"use client";

import { useActionState, useState } from "react";
import { buttonStyles, FormMessage } from "@/components/ui";
import { deleteMember, setMemberStatus, type MemberActionState } from "../actions";

const initial: MemberActionState = { status: "idle" };

export function MemberStatusButton({ memberId, inactive }: { memberId: string; inactive: boolean }) {
  const [state, action, pending] = useActionState(
    () => setMemberStatus(memberId, inactive ? "active" : "inactive"),
    initial,
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <button type="submit" disabled={pending} className={buttonStyles.secondary}>
        {pending ? "바꾸는 중…" : inactive ? "다시 활성으로" : "비활성으로 바꾸기"}
      </button>
      {!inactive && (
        <p className="text-caption text-muted">수업이 끝난 회원은 비활성으로 바꾸면 기본 목록에서 숨겨져요. 기록은 그대로 남아요.</p>
      )}
    </form>
  );
}

export function DeleteMemberButton({ memberId }: { memberId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteMember.bind(null, memberId), initial);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center justify-center text-sub font-medium text-caution-dark hover:underline"
      >
        회원 기록 영구 삭제
      </button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3 rounded-card border border-sand bg-caution-light p-4">
      <p className="text-sub font-medium text-caution-dark">
        이 회원의 정보와 모든 수업·회고 기록이 지워지고 되돌릴 수 없어요. 정말 삭제할까요?
      </p>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <input type="hidden" name="confirm" value="delete" />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setOpen(false)} className={buttonStyles.secondary}>
          취소
        </button>
        <button type="submit" disabled={pending} className={`${buttonStyles.secondary} border-caution-dark text-caution-dark`}>
          {pending ? "삭제 중…" : "영구 삭제"}
        </button>
      </div>
    </form>
  );
}
