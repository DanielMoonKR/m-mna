"use client";

import { useActionState, useState } from "react";
import { buttonStyles, ButtonLink, Field, FormMessage, inputStyles } from "@/components/ui";
import { REFLECTION_FIELDS, TEXT_MAX } from "@/lib/sessions";
import type { FormState } from "../../actions";

// 짧은 질문부터 보여주고 나머지는 펼쳐서 쓴다 (PRD 11.1)
const FIRST = new Set(["plan_vs_actual", "keep_next_time", "change_next_time", "check_next_time"]);

export function ReflectionForm({ action, defaults, cancelHref }: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: Record<string, string>;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as FormState);
  const v = state.values ?? defaults;
  const e = state.errors ?? {};
  const hasExtra = REFLECTION_FIELDS.some((f) => !FIRST.has(f.key) && v[f.key]);
  const [expanded, setExpanded] = useState(hasExtra);

  return (
    <form key={state.attempt ?? 0} action={formAction} className="flex flex-col gap-5" noValidate>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      {REFLECTION_FIELDS.map((f) => {
        const hidden = !FIRST.has(f.key) && !expanded;
        return (
          <div key={f.key} hidden={hidden}>
            <Field label={f.label} htmlFor={f.key} optional error={e[f.key]}>
              <textarea
                id={f.key}
                name={f.key}
                maxLength={TEXT_MAX}
                rows={3}
                defaultValue={v[f.key]}
                placeholder={"hint" in f ? f.hint : undefined}
                className={`${inputStyles} py-3`}
              />
            </Field>
          </div>
        );
      })}
      {!expanded && (
        <button type="button" onClick={() => setExpanded(true)} className="inline-flex min-h-11 items-center self-start text-sub font-medium text-primary-dark">
          + 회원 반응, 관찰, 효과적이었던 큐잉도 적기
        </button>
      )}
      <div className="flex flex-col gap-3">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "저장 중…" : "회고 저장"}
        </button>
        <ButtonLink href={cancelHref} variant="secondary">나중에 쓰기</ButtonLink>
      </div>
    </form>
  );
}
