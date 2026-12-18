import type { Metadata } from "next";
import { Suspense } from "react";
import { requireActiveExpert } from "@/lib/auth";
import { formatDate } from "@/lib/members";
import { emptyExercise, exerciseToDraft, UUID_RE, type ExerciseDraft } from "@/lib/sessions";
import { getExerciseNames, getSessionBundle } from "@/lib/sessions-server";
import { saveProgram } from "../actions";
import { ProgramForm } from "../program-form";

export const metadata: Metadata = { title: "새 프로그램 | MomFlow Pro" };

async function NewProgram({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireActiveExpert("/app/programs/new");
  const sp = await searchParams;
  const fromSession = typeof sp.fromSession === "string" && UUID_RE.test(sp.fromSession) ? sp.fromSession : null;

  // 수업을 프로그램으로 저장: 그 수업의 운동(제외한 운동 빼고)을 채워 둔다
  let exercises: ExerciseDraft[] = [emptyExercise()];
  let note = "";
  let cancelHref = "/app/programs";
  if (fromSession) {
    const bundle = await getSessionBundle(fromSession);
    if (bundle) {
      const kept = bundle.exercises.filter((e) => e.actual_status !== "skipped");
      if (kept.length > 0) {
        exercises = kept.map((e) => {
          const d = exerciseToDraft(e);
          delete d.id;
          return d;
        });
      }
      note = `${formatDate(bundle.session.session_date)} 수업에서 저장`;
      cancelHref = `/app/sessions/${fromSession}`;
    }
  }
  const suggestions = await getExerciseNames();

  return (
    <ProgramForm
      action={saveProgram.bind(null, null)}
      defaults={{ title: "", purpose: "", tags: "", changeNote: note }}
      exercises={exercises}
      suggestions={suggestions}
      cancelHref={cancelHref}
      isNew
    />
  );
}

export default function NewProgramPage({ searchParams }: PageProps<"/app/programs/new">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">프로그램</p>
      <h1 className="text-h1 mt-1">새 프로그램</h1>
      <p className="text-body mt-2 text-muted">회원 이름이나 건강 정보는 넣지 말고, 여러 회원에게 쓸 수 있는 구성만 저장해요.</p>
      <div className="mt-7">
        <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
          <NewProgram searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
