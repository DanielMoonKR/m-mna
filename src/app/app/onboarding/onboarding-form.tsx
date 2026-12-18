"use client";

import { useActionState } from "react";
import { buttonStyles, Field, FormMessage, inputStyles } from "@/components/ui";
import { DISCIPLINE_OPTIONS, EXPERIENCE_OPTIONS } from "@/lib/site";
import { saveProfile, type OnboardingState } from "./actions";

const initial: OnboardingState = { status: "idle" };

function OptionGroup({ name, legend, options, defaultValue, error }: {
  name: string;
  legend: string;
  options: readonly string[];
  defaultValue?: string | null;
  error?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sub font-medium text-ink">{legend}</legend>
      <div className="mt-1.5 grid grid-cols-2 gap-2">
        {options.map((opt) => (
          <label key={opt} className="relative">
            <input type="radio" name={name} value={opt} defaultChecked={defaultValue === opt} className="peer sr-only" />
            <span className="flex min-h-12 cursor-pointer items-center justify-center rounded-box border border-sand bg-surface px-3 text-body peer-checked:border-primary-dark peer-checked:bg-primary-light peer-checked:font-bold peer-checked:text-primary-dark peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
              {opt}
            </span>
          </label>
        ))}
      </div>
      {error && <p className="text-caption text-caution-dark" role="alert">{error}</p>}
    </fieldset>
  );
}

export function OnboardingForm({ defaults }: {
  defaults: { displayName: string; discipline: string | null; experienceBand: string | null };
}) {
  const [state, action, pending] = useActionState(saveProfile, initial);
  const e = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-6">
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Field label="표시 이름" htmlFor="displayName" hint="앱에서 보이는 이름이에요. 활동명도 괜찮아요." error={e.displayName}>
        <input id="displayName" name="displayName" maxLength={50} required defaultValue={defaults.displayName} autoComplete="nickname" className={inputStyles} />
      </Field>
      <OptionGroup name="discipline" legend="지도 분야" options={DISCIPLINE_OPTIONS} defaultValue={defaults.discipline} error={e.discipline} />
      <OptionGroup name="experience" legend="산전·산후 지도 경력" options={EXPERIENCE_OPTIONS} defaultValue={defaults.experienceBand} error={e.experience} />
      <button type="submit" disabled={pending} className={buttonStyles.primary}>
        {pending ? "저장 중…" : "시작하기"}
      </button>
    </form>
  );
}
