"use client";

import { useActionState } from "react";
import { buttonStyles, ButtonLink, Field, FormMessage, inputStyles } from "@/components/ui";
import { ACTUAL_NOTES_MAX, ACTUAL_STATUS_OPTIONS, type ExerciseDraft } from "@/lib/sessions";
import type { FormState } from "../../actions";
import { ExerciseEditor } from "../../exercise-editor";

const radioCard =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-box border border-sand bg-surface px-2 text-sub peer-checked:border-primary-dark peer-checked:bg-primary-light peer-checked:font-bold peer-checked:text-primary-dark peer-focus-visible:ring-2 peer-focus-visible:ring-primary";

export function CompleteForm({ action, planned, suggestions, cancelHref }: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  planned: { id: string; name: string }[];
  suggestions: string[];
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as FormState);
  const v = state.values ?? {};
  const e = state.errors ?? {};
  let added: ExerciseDraft[] = [];
  try {
    added = v.added ? (JSON.parse(v.added) as ExerciseDraft[]) : [];
  } catch {
    added = [];
  }

  return (
    <form key={state.attempt ?? 0} action={formAction} className="flex flex-col gap-7" noValidate>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}

      <section className="flex flex-col gap-4">
        <h2 className="text-section">계획한 운동은 어떻게 했나요?</h2>
        {planned.length === 0 && <p className="text-sub text-muted">계획한 운동이 없어요. 실제로 한 운동이 있으면 아래에 추가해 주세요.</p>}
        <ol className="flex flex-col gap-3">
          {planned.map((p, i) => (
            <li key={p.id} className="rounded-card border border-sand bg-surface p-4">
              <fieldset>
                <legend className="text-[16px] font-bold"><span className="text-primary-dark">{i + 1}. </span>{p.name}</legend>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {ACTUAL_STATUS_OPTIONS.map((o) => (
                    <label key={o.value} className="relative">
                      <input
                        type="radio"
                        name={`status_${p.id}`}
                        value={o.value}
                        defaultChecked={(v[`status_${p.id}`] ?? "done") === o.value}
                        className="peer sr-only"
                      />
                      <span className={radioCard}>{o.label}</span>
                    </label>
                  ))}
                </div>
                {e[`status_${p.id}`] && <p className="text-caption mt-1.5 text-caution-dark" role="alert">{e[`status_${p.id}`]}</p>}
              </fieldset>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-section">수업 중 추가한 운동</h2>
        {e.added && <p className="text-caption text-caution-dark" role="alert">{e.added}</p>}
        <ExerciseEditor name="added" initial={added} suggestions={suggestions} addLabel="+ 추가한 운동 적기" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-section">계획과 달라진 점</h2>
        <Field label="바꾸거나 뺀 이유, 실제 진행 메모" htmlFor="actualNotes" optional error={e.actualNotes}>
          <textarea
            id="actualNotes"
            name="actualNotes"
            maxLength={ACTUAL_NOTES_MAX}
            rows={4}
            defaultValue={v.actualNotes}
            placeholder="예: 3번 운동은 회원이 피로하다고 해서 반복 수를 줄였어요."
            className={`${inputStyles} py-3`}
          />
        </Field>
      </section>

      <div className="flex flex-col gap-3">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "저장 중…" : "수업 완료하고 회고 쓰기"}
        </button>
        <ButtonLink href={cancelHref} variant="secondary">취소</ButtonLink>
      </div>
    </form>
  );
}
