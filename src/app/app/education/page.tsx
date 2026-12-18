import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, Chip } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { moduleProgress, PROGRESS_LABELS } from "@/lib/education";
import { getProgressMap, getPublishedModules } from "@/lib/education-server";

export const metadata: Metadata = { title: "교육 | MomFlow Pro" };

async function ModuleList() {
  await requireActiveExpert("/app/education");
  const [modules, progress] = await Promise.all([getPublishedModules(), getProgressMap()]);

  if (modules.length === 0) {
    return (
      <Card className="mt-5 text-center">
        <p className="text-section">교육을 준비하고 있어요</p>
        <p className="text-sub mt-1.5 text-muted">첫 모듈이 올라오면 이곳에서 볼 수 있어요.</p>
      </Card>
    );
  }

  return (
    <ul className="mt-5 flex flex-col gap-3">
      {modules.map(({ module, contents }) => {
        const p = moduleProgress(contents, progress);
        return (
          <li key={module.id}>
            <Link href={`/app/education/${module.id}`} className="block rounded-card border border-sand bg-surface p-4 hover:border-primary">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[16px] font-bold">{module.title}</p>
                <Chip>{PROGRESS_LABELS[p.status]}</Chip>
              </div>
              {module.summary && <p className="text-sub mt-1.5 line-clamp-2 text-muted">{module.summary}</p>}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-ivory" role="progressbar" aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.completed} aria-label="진도">
                <div className="h-full rounded-full bg-primary" style={{ width: `${p.total ? (p.completed / p.total) * 100 : 0}%` }} />
              </div>
              <p className="text-caption mt-1.5 text-muted">{p.completed} / {p.total} 완료</p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function EducationPage() {
  return (
    <>
      <h1 className="text-h1">교육</h1>
      <p className="text-body mt-1 text-muted">배운 내용을 다음 수업에 바로 적용해 보세요.</p>
      <Suspense fallback={<p className="text-body mt-5 text-muted">불러오는 중…</p>}>
        <ModuleList />
      </Suspense>
    </>
  );
}
