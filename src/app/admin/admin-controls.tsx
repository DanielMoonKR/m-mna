"use client";

import { useActionState } from "react";
import { INQUIRY_LABELS, type InquiryStatus } from "@/lib/admin";
import { inputStyles } from "@/components/ui";
import { setExpertStatus, setInquiryStatus, type ActionState } from "./actions";

const idle = { status: "idle" } as ActionState;
const small =
  "inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-box border px-3 text-sub font-medium disabled:opacity-60";

function Note({ state }: { state: ActionState }) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <p className={`text-caption ${state.status === "error" ? "text-caution-dark" : "text-primary-dark"}`} role={state.status === "error" ? "alert" : "status"}>
      {state.message}
    </p>
  );
}

export function ExpertStatusToggle({ id, status }: { id: string; status: "active" | "inactive" }) {
  const next = status === "active" ? "inactive" : "active";
  const [state, action, pending] = useActionState(() => setExpertStatus(id, next), idle);
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <button
        type="submit"
        disabled={pending}
        className={`${small} ${next === "inactive" ? "border-caution-dark text-caution-dark" : "border-primary-dark text-primary-dark"} bg-surface`}
      >
        {pending ? "바꾸는 중…" : next === "inactive" ? "비활성으로" : "활성으로"}
      </button>
      <Note state={state} />
    </form>
  );
}

export function InquiryStatusForm({ id, status }: { id: string; status: InquiryStatus }) {
  const [state, action, pending] = useActionState(setInquiryStatus.bind(null, id), idle);
  return (
    <form action={action} className="flex flex-col gap-1">
      <div className="flex gap-2">
        <label htmlFor={`status-${id}`} className="sr-only">처리 상태</label>
        <select id={`status-${id}`} name="status" defaultValue={status} className={`${inputStyles} min-h-11`}>
          {(Object.entries(INQUIRY_LABELS) as [InquiryStatus, string][]).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button type="submit" disabled={pending} className={`${small} border-sand bg-surface text-ink`}>
          {pending ? "저장 중…" : "저장"}
        </button>
      </div>
      <Note state={state} />
    </form>
  );
}
