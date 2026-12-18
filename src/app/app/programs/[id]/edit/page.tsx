import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireActiveExpert } from "@/lib/auth";
import { getProgram } from "@/lib/programs-server";
import { emptyExercise } from "@/lib/sessions";
import { getExerciseNames } from "@/lib/sessions-server";
import { saveProgram } from "../../actions";
import { ProgramForm } from "../../program-form";

export const metadata: Metadata = { title: "프로그램 수정 | MomFlow Pro" };

async function EditProgram({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireActiveExpert(`/app/programs/${id}/edit`);
  const [found, suggestions] = await Promise.all([getProgram(id), getExerciseNames()]);
  if (!found) notFound();
  const { program, versions } = found;
  const latest = versions[0];

  return (
    <>
      <h1 className="text-h1 mt-1 break-words">{program.title}</h1>
      <p className="text-body mt-2 text-muted">
        저장하면 {latest ? `${latest.version_no}버전은 이력에 남고 ` : ""}{(latest?.version_no ?? 0) + 1}버전이 새로 생겨요. 이미 진행한 수업은 바뀌지 않아요.
      </p>
      <div className="mt-7">
        <ProgramForm
          action={saveProgram.bind(null, program.id)}
          defaults={{ title: program.title, purpose: program.purpose ?? "", tags: program.audience_tags.join(", "), changeNote: "" }}
          exercises={latest?.content.exercises.length ? latest.content.exercises : [emptyExercise()]}
          suggestions={suggestions}
          cancelHref={`/app/programs/${program.id}`}
          isNew={false}
          nextVersion={(latest?.version_no ?? 0) + 1}
        />
      </div>
    </>
  );
}

export default function EditProgramPage({ params }: PageProps<"/app/programs/[id]/edit">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">프로그램 수정</p>
      <Suspense fallback={<p className="text-body mt-2 text-muted">불러오는 중…</p>}>
        <EditProgram params={params} />
      </Suspense>
    </>
  );
}
