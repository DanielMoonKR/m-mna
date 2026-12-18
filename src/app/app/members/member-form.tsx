"use client";

import { useActionState, useState } from "react";
import { buttonStyles, ButtonLink, Card, Checkbox, Field, FormMessage, inputStyles } from "@/components/ui";
import {
  CONSENT_METHODS,
  MEMBER_STAGES,
  NAME_MAX,
  PREGNANCY_WEEK_MAX,
  STAGE_LABELS,
  TEXT_MAX,
  type MemberFormValues,
} from "@/lib/members";
import {
  CONSENT_METHOD_LABELS,
  MEMBER_CONSENT_ITEMS,
  MEMBER_RETENTION_NOTICE,
  MEMO_SENSITIVE_INFO_NOTICE,
  POSTPARTUM_MONTH_MAX,
} from "@/lib/privacy";
import type { MemberFormState } from "./actions";

const textareaStyles = `${inputStyles} min-h-24 py-3`;

const radioCard =
  "flex min-h-12 cursor-pointer items-center justify-center rounded-box border border-sand bg-surface px-3 text-body peer-checked:border-primary-dark peer-checked:bg-primary-light peer-checked:font-bold peer-checked:text-primary-dark peer-focus-visible:ring-2 peer-focus-visible:ring-primary";

function RadioGroup({ name, legend, options, value, onChange, defaultValue, error, columns = 3 }: {
  name: string;
  legend: string;
  options: { value: string; label: string }[];
  value?: string;
  onChange?: (v: string) => void;
  defaultValue?: string;
  error?: string;
  columns?: 2 | 3;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sub font-medium text-ink">{legend}</legend>
      <div className={`mt-1.5 grid gap-2 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {options.map((opt) => (
          <label key={opt.value} className="relative">
            <input
              type="radio"
              name={name}
              value={opt.value}
              {...(onChange
                ? { checked: value === opt.value, onChange: () => onChange(opt.value) }
                : { defaultChecked: defaultValue === opt.value })}
              className="peer sr-only"
            />
            <span className={radioCard}>{opt.label}</span>
          </label>
        ))}
      </div>
      {error && <p className="text-caption text-caution-dark" role="alert">{error}</p>}
    </fieldset>
  );
}

function ConsentBlock({ prefix, label, defaults, errors }: {
  prefix: "general" | "health";
  label: string;
  defaults: MemberFormValues;
  errors: MemberFormState["errors"];
}) {
  const e = errors ?? {};
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Checkbox
          id={`${prefix}Consent`}
          name={`${prefix}Consent`}
          defaultChecked={prefix === "general" ? defaults.generalConsent : defaults.healthConsent}
        >
          {label}
        </Checkbox>
        {e[`${prefix}Consent`] && (
          <p className="text-caption text-caution-dark" role="alert">{e[`${prefix}Consent`]}</p>
        )}
      </div>
      <Field label="동의받은 날짜" htmlFor={`${prefix}ConsentDate`} error={e[`${prefix}ConsentDate`]}>
        <input
          id={`${prefix}ConsentDate`}
          name={`${prefix}ConsentDate`}
          type="date"
          required
          defaultValue={prefix === "general" ? defaults.generalConsentDate : defaults.healthConsentDate}
          className={inputStyles}
        />
      </Field>
      <RadioGroup
        name={`${prefix}ConsentMethod`}
        legend="동의받은 방식"
        options={CONSENT_METHODS.map((m) => ({ value: m, label: m === "electronic" ? "전자" : CONSENT_METHOD_LABELS[m] }))}
        defaultValue={prefix === "general" ? defaults.generalConsentMethod : defaults.healthConsentMethod}
        error={e[`${prefix}ConsentMethod`]}
      />
    </div>
  );
}

export function MemberForm({ action, defaults, submitLabel, cancelHref }: {
  action: (prev: MemberFormState, formData: FormData) => Promise<MemberFormState>;
  defaults: MemberFormValues;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as MemberFormState);
  // 오류로 돌아오면 방금 입력한 값을 다시 채운다.
  const v = state.values ?? defaults;
  const e = state.errors ?? {};
  const [stage, setStage] = useState(v.stage);
  // 제출 후 React가 폼을 비우므로, 돌아온 값으로 폼을 다시 그린다.
  const formKey = state.attempt ?? 0;

  return (
    <form key={formKey} action={formAction} className="flex flex-col gap-7" noValidate>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}

      <section className="flex flex-col gap-5">
        <h2 className="text-section">기본 정보</h2>
        <Field
          label="표시명 또는 회원 코드"
          htmlFor="displayName"
          hint="실명 대신 별칭이나 코드(예: 수요 오전 A)를 권장해요."
          error={e.displayName}
        >
          <input id="displayName" name="displayName" maxLength={NAME_MAX} required defaultValue={v.displayName} autoComplete="off" className={inputStyles} />
        </Field>

        <RadioGroup
          name="stage"
          legend="단계"
          options={MEMBER_STAGES.map((s) => ({ value: s, label: STAGE_LABELS[s] }))}
          value={stage}
          onChange={setStage}
          error={e.stage}
        />

        {stage === "prenatal" && (
          <Field label="임신 주수" htmlFor="pregnancyWeek" optional hint={`1~${PREGNANCY_WEEK_MAX}주`} error={e.pregnancyWeek}>
            <input id="pregnancyWeek" name="pregnancyWeek" type="number" inputMode="numeric" min={1} max={PREGNANCY_WEEK_MAX} defaultValue={v.pregnancyWeek} className={inputStyles} />
          </Field>
        )}
        {stage === "postpartum" && (
          <Field label="산후 개월 수" htmlFor="postpartumMonth" optional hint={`0~${POSTPARTUM_MONTH_MAX}개월. 1개월이 안 됐으면 0`} error={e.postpartumMonth}>
            <input id="postpartumMonth" name="postpartumMonth" type="number" inputMode="numeric" min={0} max={POSTPARTUM_MONTH_MAX} defaultValue={v.postpartumMonth} className={inputStyles} />
          </Field>
        )}
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-section">목표와 경험</h2>
        <Field label="목표" htmlFor="goals" optional hint="회원이 수업에서 얻고 싶은 것" error={e.goals}>
          <textarea id="goals" name="goals" maxLength={TEXT_MAX} defaultValue={v.goals} className={textareaStyles} />
        </Field>
        <Field label="운동 경험" htmlFor="exerciseHistory" optional error={e.exerciseHistory}>
          <textarea id="exerciseHistory" name="exerciseHistory" maxLength={TEXT_MAX} defaultValue={v.exerciseHistory} className={textareaStyles} />
        </Field>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-section">상태 메모</h2>
        <p className="rounded-box bg-caution-light px-4 py-3 text-sub text-caution-dark">{MEMO_SENSITIVE_INFO_NOTICE}</p>
        <Field label="회원이 말한 불편감·컨디션" htmlFor="memberNotes" optional hint="회원이 직접 표현한 말 그대로" error={e.memberNotes}>
          <textarea id="memberNotes" name="memberNotes" maxLength={TEXT_MAX} defaultValue={v.memberNotes} className={textareaStyles} />
        </Field>
        <Field label="강사 메모" htmlFor="coachNotes" optional hint="강사가 관찰한 점" error={e.coachNotes}>
          <textarea id="coachNotes" name="coachNotes" maxLength={TEXT_MAX} defaultValue={v.coachNotes} className={textareaStyles} />
        </Field>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-section">동의 확인</h2>
        <p className="text-sub text-muted">
          두 가지 동의를 모두 받아야 저장할 수 있어요. 동의서는 강사님이 보관해 주세요.
        </p>
        <Card className="flex flex-col gap-6">
          <ConsentBlock prefix="general" label={MEMBER_CONSENT_ITEMS.general} defaults={v} errors={e} />
          <hr className="border-sand" />
          <ConsentBlock prefix="health" label={MEMBER_CONSENT_ITEMS.health} defaults={v} errors={e} />
        </Card>
        <p className="text-caption text-muted">{MEMBER_RETENTION_NOTICE}</p>
      </section>

      <div className="flex flex-col gap-3">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "저장 중…" : submitLabel}
        </button>
        <ButtonLink href={cancelHref} variant="secondary">취소</ButtonLink>
      </div>
    </form>
  );
}
