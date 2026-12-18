import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Card, Chip, FormMessage } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { koreaDate, PROGRAM_STATUS_LABELS, type ProgramExercise } from "@/lib/programs";
import { getProgram } from "@/lib/programs-server";
import { CopyProgramButton, DeleteProgramButton, ProgramStatusButton } from "./program-actions";

export const metadata: Metadata = { title: "프로그램 | MomFlow Pro" };

const SAVED: Record<string, string> = {
  created: "프로그램을 저장했어요. 이 프로그램으로 바로 수업을 시작할 수 있어요.",
  version: "새 버전으로 저장했어요. 이전 버전은 아래 이력에 남아 있어요.",
  nochange: "바뀐 내용이 없어서 새 버전을 만들지 않았어요.",
  copied: "복제했어요. 이름과 구성을 바꿔 새 프로그램으로 다듬어 보세요.",
  archived: "보관했어요. 보관 목록에서 다시 꺼낼 수 있어요.",
  active: "다시 사용 중으로 옮겼어요.",
};

function Text({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <h4 className="text-caption font-medium text-muted">{label}</h4>
      <p className="text-sub mt-0.5 whitespace-pre-wrap break-words">{value}</p>
    </div>
  );
}

function ExerciseList({ exercises }: { exercises: ProgramExercise[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {exercises.map((e, i) => (
        <li key={i}>
          <Card className="flex flex-col gap-2">
            <p className="text-[16px] font-bold break-words">
              <span className="text-primary-dark">{i + 1}. </span>
              {e.exercise_name}
            </p>
            <Text label="목적" value={e.purpose} />
            <Text label="선택 이유" value={e.selection_reason} />
            <Text label="강도·반복" value={e.dosage_note} />
            <Text label="큐잉" value={e.cueing_note} />
            <Text label="대체안" value={e.alternative_note} />
          </Card>
        </li>
      ))}
    </ol>
  );
}

async function ProgramDetail({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  await requireActiveExpert(`/app/programs/${id}`);
  const found = await getProgram(id);
  if (!found) notFound();
  const { program, versions } = found;
  const saved = (await searchParams).saved;
  const savedMessage = typeof saved === "string" ? SAVED[saved] : undefined;
  const latest = versions[0];
  const archived = program.status === "archived";

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Chip>{latest ? `${latest.version_no}버전` : "버전 없음"}</Chip>
        {archived && <Chip tone="caution">{PROGRAM_STATUS_LABELS.archived}</Chip>}
      </div>
      <h1 className="text-h1 mt-2 break-words">{program.title}</h1>
      {program.audience_tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {program.audience_tags.map((t) => (
            <span key={t} className="whitespace-nowrap rounded-full bg-surface px-2.5 py-0.5 text-caption text-muted border border-sand">#{t}</span>
          ))}
        </div>
      )}
      {program.purpose && <p className="text-body mt-3 whitespace-pre-wrap break-words text-muted">{program.purpose}</p>}

      {savedMessage && <div className="mt-5"><FormMessage tone="success">{savedMessage}</FormMessage></div>}

      <div className="mt-5 flex flex-col gap-2">
        {!archived && latest && (
          <ButtonLink href={`/app/sessions/new?program=${program.id}`}>이 프로그램으로 수업 시작</ButtonLink>
        )}
        <ButtonLink href={`/app/programs/${program.id}/edit`} variant="secondary">수정 (새 버전)</ButtonLink>
        <div className="grid grid-cols-2 gap-2">
          <CopyProgramButton programId={program.id} />
          <ProgramStatusButton programId={program.id} archived={archived} />
        </div>
      </div>

      <section className="mt-7">
        <h2 className="text-section">운동 순서 {latest && <span className="text-muted">{latest.content.exercises.length}</span>}</h2>
        <div className="mt-3">
          {latest && latest.content.exercises.length > 0 ? (
            <ExerciseList exercises={latest.content.exercises} />
          ) : (
            <Card><p className="text-body text-muted">운동이 없어요.</p></Card>
          )}
        </div>
      </section>

      <section className="mt-7">
        <h2 className="text-section">버전 이력</h2>
        <ol className="mt-3 flex flex-col gap-2">
          {versions.map((v, i) => (
            <li key={v.id}>
              <details className="group rounded-card border border-sand bg-surface">
                <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold">
                      {v.version_no}버전 {i === 0 && <span className="text-sub font-medium text-primary-dark">· 현재</span>}
                    </p>
                    <p className="text-sub mt-0.5 break-words text-muted">{v.change_note || "수정 메모 없음"}</p>
                  </div>
                  <span className="text-caption shrink-0 whitespace-nowrap text-muted">{koreaDate(v.created_at)}</span>
                </summary>
                <div className="border-t border-sand p-4">
                  {v.content.title && v.content.title !== program.title && (
                    <p className="text-caption mb-2 text-muted">당시 이름: {v.content.title}</p>
                  )}
                  <ol className="flex flex-col gap-1">
                    {v.content.exercises.map((e, j) => (
                      <li key={j} className="text-sub break-words">
                        <span className="text-primary-dark">{j + 1}.</span> {e.exercise_name}
                        {e.dosage_note && <span className="text-muted"> · {e.dosage_note}</span>}
                      </li>
                    ))}
                  </ol>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-7 flex flex-col gap-3" aria-label="프로그램 관리">
        <DeleteProgramButton programId={program.id} />
      </section>
      <Link href={archived ? "/app/programs?view=archived" : "/app/programs"} className="text-sub mt-4 inline-flex min-h-11 items-center font-medium text-primary-dark">
        ← 프로그램 목록
      </Link>
    </>
  );
}

export default function ProgramPage({ params, searchParams }: PageProps<"/app/programs/[id]">) {
  return (
    <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
      <ProgramDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
