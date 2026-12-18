import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Card, Chip } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { CONTENT_TYPE_LABELS, moduleProgress, PROGRESS_LABELS } from "@/lib/education";
import { getModuleWithContents, getProgressMap } from "@/lib/education-server";

export const metadata: Metadata = { title: "교육 | MomFlow Pro" };

async function ModuleView({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  await requireActiveExpert(`/app/education/${moduleId}`);
  const data = await getModuleWithContents(moduleId);
  if (!data) notFound();
  const { module, contents } = data;
  const progress = await getProgressMap(contents.map((c) => c.id));
  const p = moduleProgress(contents, progress);
  const nextUp = contents.find((c) => progress.get(c.id)?.status !== "completed") ?? contents[0];

  return (
    <>
      <Link href="/app/education" className="text-sub inline-flex min-h-11 items-center font-medium text-primary-dark">← 교육 목록</Link>
      <h1 className="text-h1 mt-1 break-words">{module.title}</h1>
      <p className="text-sub mt-1 font-medium text-muted">{PROGRESS_LABELS[p.status]} · {p.completed} / {p.total} 완료</p>
      {module.summary && <p className="text-body mt-4 whitespace-pre-wrap">{module.summary}</p>}

      {(module.objectives || module.audience) && (
        <Card className="mt-5 flex flex-col gap-3">
          {module.audience && (
            <div>
              <h2 className="text-sub font-medium text-muted">대상</h2>
              <p className="text-body mt-1">{module.audience}</p>
            </div>
          )}
          {module.objectives && (
            <div>
              <h2 className="text-sub font-medium text-muted">학습 목표</h2>
              <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-body">
                {module.objectives.split("\n").filter(Boolean).map((o) => <li key={o}>{o}</li>)}
              </ul>
            </div>
          )}
        </Card>
      )}

      {nextUp && (
        <ButtonLink href={`/app/education/${module.id}/${nextUp.id}`} className="mt-5 w-full">
          {p.status === "not_started" ? "학습 시작" : p.status === "completed" ? "처음부터 다시 보기" : "이어서 보기"}
        </ButtonLink>
      )}

      <section className="mt-7">
        <h2 className="text-section">구성</h2>
        {contents.length === 0 ? (
          <Card className="mt-3"><p className="text-body text-muted">콘텐츠를 준비하고 있어요.</p></Card>
        ) : (
          <ol className="mt-3 flex flex-col gap-2">
            {contents.map((c, i) => {
              const s = progress.get(c.id)?.status ?? "not_started";
              return (
                <li key={c.id}>
                  <Link href={`/app/education/${module.id}/${c.id}`} className="flex items-center justify-between gap-3 rounded-card border border-sand bg-surface p-4 hover:border-primary">
                    <div className="min-w-0">
                      <p className="text-caption font-medium text-muted">{i + 1}. {CONTENT_TYPE_LABELS[c.content_type]}</p>
                      <p className="text-[16px] font-bold break-words">{c.title}</p>
                    </div>
                    <Chip tone="stage">{s === "completed" ? "✓ 완료" : PROGRESS_LABELS[s]}</Chip>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </>
  );
}

export default function ModulePage({ params }: PageProps<"/app/education/[moduleId]">) {
  return (
    <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
      <ModuleView params={params} />
    </Suspense>
  );
}
