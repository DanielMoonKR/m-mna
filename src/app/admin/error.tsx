"use client";

import { buttonStyles, FormMessage } from "@/components/ui";

// 네트워크 오류 등으로 화면이나 저장이 실패했을 때. 성공한 것처럼 보이지 않게 분명히 알린다.
export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-col gap-4 pt-6">
      <FormMessage tone="error">문제가 생겨서 화면을 불러오지 못했어요. 저장하던 내용이 있다면 저장되지 않았을 수 있어요.</FormMessage>
      <button type="button" onClick={() => retry()} className={buttonStyles.primary}>
        다시 시도
      </button>
    </div>
  );
}
