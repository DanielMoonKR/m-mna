"use client";

import { useActionState, useState } from "react";
import { buttonStyles, ButtonLink, Field, FormMessage, inputStyles } from "@/components/ui";
import { CONTENT_LIMITS, CONTENT_TYPES, MODULE_LIMITS, PUBLISH_OPTIONS } from "@/lib/admin";
import { CONTENT_TYPE_LABELS } from "@/lib/education";
import type { ActionState, FormState } from "./actions";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

function StatusAndOrder({ v, e }: { v: Record<string, string>; e: Record<string, string> }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="게시 상태" htmlFor="publish_status" error={e.publish_status} hint="게시해야 강사에게 보여요.">
        <select id="publish_status" name="publish_status" defaultValue={v.publish_status || "draft"} className={inputStyles}>
          {PUBLISH_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </Field>
      <Field label="순서" htmlFor="sort_order" error={e.sort_order} hint="작은 숫자가 먼저">
        <input id="sort_order" name="sort_order" type="number" inputMode="numeric" min={0} max={9999} defaultValue={v.sort_order || "0"} className={inputStyles} />
      </Field>
    </div>
  );
}

export function ModuleForm({ action, defaults, cancelHref, submitLabel }: {
  action: Action;
  defaults: Record<string, string>;
  cancelHref: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as FormState);
  const v = state.values ?? defaults;
  const e = state.errors ?? {};
  return (
    <form key={state.attempt ?? 0} action={formAction} className="flex flex-col gap-5" noValidate>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Field label="제목" htmlFor="title" error={e.title}>
        <input id="title" name="title" maxLength={MODULE_LIMITS.title} defaultValue={v.title} className={inputStyles} />
      </Field>
      <Field label="소개" htmlFor="summary" optional error={e.summary} hint="공개 교육 소개 페이지에도 보여요.">
        <textarea id="summary" name="summary" rows={3} maxLength={MODULE_LIMITS.summary} defaultValue={v.summary} className={`${inputStyles} py-3`} />
      </Field>
      <Field label="학습 목표" htmlFor="objectives" optional error={e.objectives} hint="줄마다 하나씩">
        <textarea id="objectives" name="objectives" rows={3} maxLength={MODULE_LIMITS.objectives} defaultValue={v.objectives} className={`${inputStyles} py-3`} />
      </Field>
      <Field label="대상" htmlFor="audience" optional error={e.audience}>
        <input id="audience" name="audience" maxLength={MODULE_LIMITS.audience} defaultValue={v.audience} className={inputStyles} />
      </Field>
      <StatusAndOrder v={v} e={e} />
      <div className="flex flex-col gap-3">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>{pending ? "저장 중…" : submitLabel}</button>
        <ButtonLink href={cancelHref} variant="secondary" className="border-0 bg-transparent text-muted">취소</ButtonLink>
      </div>
    </form>
  );
}

const BODY_LABEL: Record<string, { label: string; hint: string; rows: number }> = {
  article: { label: "본문", hint: "줄바꿈이 그대로 보여요.", rows: 10 },
  video: { label: "유튜브 주소", hint: "비워 두면 '영상이 곧 올라와요'로 보여요.", rows: 1 },
  file: { label: "자료 주소 (https)", hint: "구글 드라이브 등 공유 링크", rows: 1 },
  task: { label: "과제 설명", hint: "적용 과제의 배경이나 방법", rows: 5 },
};

export function ContentForm({ action, defaults, cancelHref, submitLabel }: {
  action: Action;
  defaults: Record<string, string>;
  cancelHref: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as FormState);
  const v = state.values ?? defaults;
  const e = state.errors ?? {};
  const [type, setType] = useState(v.content_type || "article");
  const body = BODY_LABEL[type] ?? BODY_LABEL.article;
  return (
    <form key={state.attempt ?? 0} action={formAction} className="flex flex-col gap-5" noValidate>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Field label="유형" htmlFor="content_type" error={e.content_type}>
        <select id="content_type" name="content_type" value={type} onChange={(ev) => setType(ev.target.value)} className={inputStyles}>
          {CONTENT_TYPES.map((t) => <option key={t} value={t}>{CONTENT_TYPE_LABELS[t]}</option>)}
        </select>
      </Field>
      <Field label="제목" htmlFor="title" error={e.title}>
        <input id="title" name="title" maxLength={CONTENT_LIMITS.title} defaultValue={v.title} className={inputStyles} />
      </Field>
      <Field label={body.label} htmlFor="body_or_url" optional error={e.body_or_url} hint={body.hint}>
        {body.rows === 1 ? (
          <input id="body_or_url" name="body_or_url" type="url" inputMode="url" maxLength={2000} defaultValue={v.body_or_url} className={inputStyles} />
        ) : (
          <textarea id="body_or_url" name="body_or_url" rows={body.rows} maxLength={CONTENT_LIMITS.body_or_url} defaultValue={v.body_or_url} className={`${inputStyles} py-3`} />
        )}
      </Field>
      <Field label="핵심 질문" htmlFor="key_questions" optional error={e.key_questions} hint="줄마다 하나씩">
        <textarea id="key_questions" name="key_questions" rows={3} maxLength={CONTENT_LIMITS.key_questions} defaultValue={v.key_questions} className={`${inputStyles} py-3`} />
      </Field>
      <Field label="적용 과제" htmlFor="practice_task" optional error={e.practice_task} hint="적으면 강사가 회원·수업에 연결해 기록할 수 있어요.">
        <textarea id="practice_task" name="practice_task" rows={3} maxLength={CONTENT_LIMITS.practice_task} defaultValue={v.practice_task} className={`${inputStyles} py-3`} />
      </Field>
      <StatusAndOrder v={v} e={e} />
      <p className="text-caption text-muted">모듈이 게시 상태일 때만 게시한 콘텐츠가 강사에게 보여요. 진단·처방·치료 같은 의료 표현은 쓰지 않아요.</p>
      <div className="flex flex-col gap-3">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>{pending ? "저장 중…" : submitLabel}</button>
        <ButtonLink href={cancelHref} variant="secondary" className="border-0 bg-transparent text-muted">취소</ButtonLink>
      </div>
    </form>
  );
}

export function DeleteButton({ action, label, warning }: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  label: string;
  warning: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as ActionState);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center justify-center text-sub font-medium text-caution-dark hover:underline">
        {label}
      </button>
    );
  }
  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-card border border-sand bg-caution-light p-4">
      <p className="text-sub font-medium text-caution-dark">{warning}</p>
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
