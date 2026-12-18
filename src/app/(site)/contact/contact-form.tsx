"use client";

import { useActionState } from "react";
import { buttonStyles, Checkbox, Field, FormMessage, inputStyles } from "@/components/ui";
import { INQUIRY_TYPES } from "@/lib/site";
import { submitInquiry, type ContactState } from "./actions";

const initial: ContactState = { status: "idle" };

export function ContactForm({ defaultType }: { defaultType?: string }) {
  const [state, action, pending] = useActionState(submitInquiry, initial);

  if (state.status === "success") {
    return <FormMessage tone="success">{state.message}</FormMessage>;
  }

  const v = state.values;
  const e = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.status === "error" && state.message && <FormMessage tone="error">{state.message}</FormMessage>}

      <Field label="이름" htmlFor="name" optional error={e.name}>
        <input id="name" name="name" autoComplete="name" maxLength={50} defaultValue={v?.name} className={inputStyles} />
      </Field>

      <Field label="이메일" htmlFor="email" error={e.email} hint="답변을 받을 주소예요.">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={v?.email}
          className={inputStyles}
          aria-invalid={Boolean(e.email)}
        />
      </Field>

      <Field label="문의 유형" htmlFor="type" error={e.type}>
        <select
          id="type"
          name="type"
          required
          defaultValue={v?.type ?? defaultType ?? ""}
          className={inputStyles}
          aria-invalid={Boolean(e.type)}
        >
          <option value="" disabled>
            골라 주세요
          </option>
          {INQUIRY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="내용" htmlFor="message" error={e.message}>
        <textarea
          id="message"
          name="message"
          required
          rows={6}
          maxLength={4000}
          defaultValue={v?.message}
          className={`${inputStyles} py-3`}
          aria-invalid={Boolean(e.message)}
        />
      </Field>

      {/* 스팸 방지용 숨은 칸 */}
      <div className="hidden" aria-hidden>
        <label htmlFor="website">웹사이트</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="rounded-box border border-sand bg-surface p-4">
        <p className="text-sub font-bold">개인정보 수집·이용 안내</p>
        <ul className="text-caption mt-2 flex flex-col gap-1 text-muted">
          <li>· 목적: 문의 확인과 답변</li>
          <li>· 항목: 이름(선택), 이메일, 문의 유형과 내용</li>
          <li>· 보유 기간: 답변 완료 후 1년</li>
          <li>· 동의하지 않을 수 있으며, 이 경우 문의를 보낼 수 없어요.</li>
        </ul>
        <div className="mt-2">
          <Checkbox id="consent" name="consent">
            위 내용을 읽고 개인정보 수집·이용에 동의해요 (필수)
          </Checkbox>
        </div>
        {e.consent && (
          <p className="text-caption text-caution-dark" role="alert">
            {e.consent}
          </p>
        )}
      </div>

      <p className="text-caption text-muted">회원의 건강 정보나 연락처는 문의 내용에 적지 마세요.</p>

      <button type="submit" disabled={pending} className={buttonStyles.primary}>
        {pending ? "보내는 중…" : "문의 보내기"}
      </button>
    </form>
  );
}
