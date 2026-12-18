import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { ButtonLink, Card, FormMessage } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { getSessionOverview, type SessionListItem } from "@/lib/session-list";
import { SessionRow } from "./session-row";

export const metadata: Metadata = { title: "수업 | MomFlow Pro" };

function Group({ title, items, empty, hrefFor }: {
  title: string;
  items: SessionListItem[];
  empty?: ReactNode;
  hrefFor?: (s: SessionListItem) => string;
}) {
  if (items.length === 0 && !empty) return null;
  return (
    <section className="mt-7">
      <h2 className="text-section">{title} {items.length > 0 && <span className="text-muted">{items.length}</span>}</h2>
      {items.length === 0 ? (
        <Card className="mt-3"><p className="text-body text-muted">{empty}</p></Card>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {items.map((s) => <li key={s.id}><SessionRow s={s} href={hrefFor?.(s)} /></li>)}
        </ul>
      )}
    </section>
  );
}

async function SessionList() {
  await requireActiveExpert("/app/sessions");
  const o = await getSessionOverview();
  if (o.error) return <div className="mt-5"><FormMessage tone="error">수업 목록을 불러오지 못했어요. 새로고침해 주세요.</FormMessage></div>;

  const nothing = o.today.length + o.upcoming.length + o.needsReflection.length + o.recentCompleted.length === 0;
  if (nothing) {
    return (
      <Card className="mt-5 text-center">
        <p className="text-section">첫 수업을 설계해 보세요</p>
        <p className="text-sub mt-1.5 text-muted">오늘 컨디션 → 목표 → 전략 → 운동 순서로 준비해요.</p>
        <ButtonLink href="/app/sessions/new" className="mt-4 w-full">새 수업 설계</ButtonLink>
      </Card>
    );
  }

  return (
    <>
      <Group title="오늘 수업" items={o.today} empty="오늘 예정된 수업이 없어요." />
      <Group title="회고 필요" items={o.needsReflection} hrefFor={(s) => `/app/sessions/${s.id}/reflection`} />
      <Group title="예정·작성 중" items={o.upcoming} />
      <Group title="최근 완료" items={o.recentCompleted} />
    </>
  );
}

export default function SessionsPage() {
  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-h1">수업</h1>
        <ButtonLink href="/app/sessions/new" className="min-h-11 px-4">+ 새 수업</ButtonLink>
      </div>
      <Suspense fallback={<p className="text-body mt-5 text-muted">불러오는 중…</p>}>
        <SessionList />
      </Suspense>
    </>
  );
}
