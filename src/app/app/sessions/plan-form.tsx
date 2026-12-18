"use client";

import { useActionState } from "react";
import { buttonStyles, ButtonLink, Field, FormMessage, inputStyles } from "@/components/ui";
import { MEMO_SENSITIVE_INFO_NOTICE } from "@/lib/privacy";
import { PLAN_FIELDS, TEXT_MAX, type ExerciseDraft } from "@/lib/sessions";
import type { FormState } from "./actions";
import { ExerciseEditor } from "./exercise-editor";

const SECTIONS = [
  { id: "state", title: "1. 오늘 상태와 확인할 점" },
  { id: "goal", title: "2. 목표" },
  { id: "strategy", title: "3. 전략" },
] as const;

function parseDrafts(raw: string | undefined, fallback: ExerciseDraft[]): ExerciseDraft[] {
  if (!raw) return fallback;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? (v as ExerciseDraft[]) : fallback;
  } catch {
    return fallback;
  }
}

export function PlanForm({ action, defaults, exercises, suggestions, cancelHref }: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: Record<string, string>;
  exercises: ExerciseDraft[];
  suggestions: string[];
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as FormState);
  const v = state.values ?? defaults;
  const e = state.errors ?? {};

  return (
    <form key={state.attempt ?? 0} action={formAction} className="flex flex-col gap-7" noValidate>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}

      <Field label="수업 날짜" htmlFor="sessionDate" error={e.sessionDate}>
        <input id="sessionDate" name="sessionDate" type="date" required defaultValue={v.sessionDate} className={inputStyles} />
      </Field>

      {SECTIONS.map((section) => (
        <section key={section.id} className="flex flex-col gap-4">
          <h2 className="text-section">{section.title}</h2>
          {section.id === "state" && (
            <p className="rounded-box bg-caution-light px-4 py-3 text-sub text-caution-dark">{MEMO_SENSITIVE_INFO_NOTICE}</p>
          )}
          {PLAN_FIELDS.filter((f) => f.section === section.id).map((f) => (
            <Field key={f.key} label={f.label} htmlFor={f.key} optional error={e[f.key]}>
              <textarea id={f.key} name={f.key} maxLength={TEXT_MAX} rows={3} defaultValue={v[f.key]} placeholder={f.hint} className={`${inputStyles} py-3`} />
            </Field>
          ))}
        </section>
      ))}

      <section className="flex flex-col gap-4">
        <h2 className="text-section">4. 운동 구성</h2>
        <p className="text-sub text-muted">이 운동을 지금 선택한 이유를 기록해보세요. 순서는 화살표로 바꿀 수 있어요.</p>
        {e.exercises && <p className="text-caption text-caution-dark" role="alert">{e.exercises}</p>}
        <ExerciseEditor
          name="exercises"
          initial={parseDrafts(state.values?.exercises, exercises)}
          suggestions={suggestions}
          emptyText="아직 운동이 없어요. 목표와 전략을 먼저 적고 운동을 추가해 보세요."
        />
      </section>

      <div className="flex flex-col gap-3">
        <button type="submit" name="intent" value="scheduled" disabled={pending} className={buttonStyles.primary}>
          {pending ? "저장 중…" : "설계 완료"}
        </button>
        <button type="submit" name="intent" value="draft" disabled={pending} className={buttonStyles.secondary}>
          임시저장
        </button>
        <ButtonLink href={cancelHref} variant="secondary" className="border-0 bg-transparent text-muted">취소</ButtonLink>
      </div>
    </form>
  );
}
