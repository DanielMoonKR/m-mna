import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, Card, Chip, FormMessage } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { koreaDate } from "@/lib/programs";
import { listPrograms } from "@/lib/programs-server";

export const metadata: Metadata = { title: "프로그램 | MomFlow Pro" };

async function ProgramList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireActiveExpert("/app/programs");
  const sp = await searchParams;
  const archived = sp.view === "archived";
  const programs = await listPrograms(archived ? "archived" : "active");

  return (
    <>
      {sp.saved === "deleted" && <div className="mt-5"><FormMessage tone="success">프로그램을 삭제했어요.</FormMessage></div>}
      <div className="mt-5 flex gap-2" role="tablist" aria-label="프로그램 보기">
        {[
          { href: "/app/programs", label: "사용 중", active: !archived },
          { href: "/app/programs?view=archived", label: "보관", active: archived },
        ].map((t) => (
          <Link
            key={t.href}
            href={t.href}
            role="tab"
            aria-selected={t.active}
            className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sub font-medium ${t.active ? "border-primary-dark bg-primary-light text-primary-dark" : "border-sand bg-surface text-muted"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {programs.length === 0 ? (
        <Card className="mt-4 text-center">
          {archived ? (
            <p className="text-body text-muted">보관한 프로그램이 없어요.</p>
          ) : (
            <>
              <p className="text-section">자주 쓰는 수업 구성을 저장해 보세요</p>
              <p className="text-sub mt-1.5 text-muted">완료한 수업에서 &lsquo;프로그램으로 저장&rsquo;을 누르거나 새로 만들 수 있어요. 저장한 프로그램으로 바로 수업을 시작할 수 있어요.</p>
              <ButtonLink href="/app/programs/new" className="mt-4 w-full">새 프로그램</ButtonLink>
            </>
          )}
        </Card>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {programs.map((p) => (
            <li key={p.id}>
              <Link href={`/app/programs/${p.id}`} className="block rounded-card border border-sand bg-surface p-4 hover:border-primary">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[16px] font-bold break-words">{p.title}</p>
                  <Chip>{p.latest_version}버전</Chip>
                </div>
                {p.purpose && <p className="text-sub mt-1 line-clamp-2 text-muted">{p.purpose}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {p.audience_tags.map((t) => (
                    <span key={t} className="whitespace-nowrap rounded-full bg-ivory px-2.5 py-0.5 text-caption text-muted">#{t}</span>
                  ))}
                </div>
                <p className="text-caption mt-2 text-muted">운동 {p.exercise_count}개 · 수정 {koreaDate(p.updated_at)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function ProgramsPage({ searchParams }: PageProps<"/app/programs">) {
  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-h1">프로그램</h1>
        <ButtonLink href="/app/programs/new" className="min-h-11 px-4">+ 새 프로그램</ButtonLink>
      </div>
      <p className="text-body mt-2 text-muted">반복해서 쓰는 수업 구성을 저장하고 버전으로 다듬어요.</p>
      <Suspense fallback={<p className="text-body mt-5 text-muted">불러오는 중…</p>}>
        <ProgramList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
