"use client";

import { useActionState } from "react";
import { buttonStyles, ButtonLink, Field, FormMessage, inputStyles } from "@/components/ui";
import { CHANGE_NOTE_MAX, PURPOSE_MAX, TITLE_MAX } from "@/lib/programs";
import type { ExerciseDraft } from "@/lib/sessions";
import { ExerciseEditor } from "../sessions/exercise-editor";
import type { FormState } from "./actions";

function parseDrafts(raw: string | undefined, fallback: ExerciseDraft[]): ExerciseDraft[] {
  if (!raw) return fallback;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? (v as ExerciseDraft[]) : fallback;
  } catch {
    return fallback;
  }
}

export function ProgramForm({ action, defaults, exercises, suggestions, cancelHref, isNew, nextVersion }: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: Record<string, string>;
  exercises: ExerciseDraft[];
  suggestions: string[];
  cancelHref: string;
  isNew: boolean;
  nextVersion?: number;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as FormState);
  const v = state.values ?? defaults;
  const e = state.errors ?? {};

  return (
    <form key={state.attempt ?? 0} action={formAction} className="flex flex-col gap-7" noValidate>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}

      <section className="flex flex-col gap-4">
        <h2 className="text-section">1. 프로그램 정보</h2>
        <Field label="프로그램 이름" htmlFor="title" error={e.title}>
          <input id="title" name="title" required maxLength={TITLE_MAX} defaultValue={v.title} className={inputStyles} placeholder="예: 산후 초기 호흡·골반 안정 기본" />
        </Field>
        <Field label="목적" htmlFor="purpose" optional error={e.purpose} hint="어떤 회원에게, 무엇을 위해 쓰는 프로그램인지 적어 두면 다시 고를 때 쉬워요.">
          <textarea id="purpose" name="purpose" maxLength={PURPOSE_MAX} rows={3} defaultValue={v.purpose} className={`${inputStyles} py-3`} />
        </Field>
        <Field label="대상 태그" htmlFor="tags" optional error={e.tags} hint="쉼표로 구분해요. 예: 산후 6주 이후, 골반 안정">
          <input id="tags" name="tags" defaultValue={v.tags} className={inputStyles} autoComplete="off" />
        </Field>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-section">2. 운동 순서</h2>
        <p className="text-sub text-muted">운동마다 선택 이유를 남겨 두면 다른 회원에게 적용할 때 판단하기 쉬워요.</p>
        {e.exercises && <p className="text-caption text-caution-dark" role="alert">{e.exercises}</p>}
        <ExerciseEditor
          name="exercises"
          initial={parseDrafts(state.values?.exercises, exercises)}
          suggestions={suggestions}
          emptyText="아직 운동이 없어요. 운동을 추가해 주세요."
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-section">3. {isNew ? "메모" : `수정 메모 (${nextVersion ?? ""}버전)`}</h2>
        <Field
          label={isNew ? "처음 저장 메모" : "무엇을, 왜 바꿨나요?"}
          htmlFor="changeNote"
          optional
          error={e.changeNote}
          hint={isNew ? "비워 두면 '처음 저장'으로 남아요." : "바꾼 이유를 남겨 두면 버전 이력에서 다시 볼 수 있어요."}
        >
          <textarea id="changeNote" name="changeNote" maxLength={CHANGE_NOTE_MAX} rows={2} defaultValue={v.changeNote} className={`${inputStyles} py-3`} />
        </Field>
      </section>

      <div className="flex flex-col gap-3">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "저장 중…" : isNew ? "프로그램 저장" : "새 버전으로 저장"}
        </button>
        <ButtonLink href={cancelHref} variant="secondary" className="border-0 bg-transparent text-muted">취소</ButtonLink>
      </div>
    </form>
  );
}
