"use client";

import { buttonStyles, FormMessage } from "@/components/ui";

// 공개 페이지 오류. 문의 전송 등이 실패했을 때 성공한 것처럼 보이지 않게 알린다.
export default function SiteError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-14">
      <FormMessage tone="error">문제가 생겨서 화면을 불러오지 못했어요. 보내던 내용이 있다면 전송되지 않았을 수 있어요.</FormMessage>
      <button type="button" onClick={() => retry()} className={buttonStyles.primary}>
        다시 시도
      </button>
    </section>
  );
}
