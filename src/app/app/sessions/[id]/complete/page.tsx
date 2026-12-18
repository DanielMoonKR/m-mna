import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { requireActiveExpert } from "@/lib/auth";
import { formatDate } from "@/lib/members";
import { getExerciseNames, getSessionBundle } from "@/lib/sessions-server";
import { completeSession } from "../../actions";
import { CompleteForm } from "./complete-form";

export const metadata: Metadata = { title: "수업 완료 | MomFlow Pro" };

async function Complete({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireActiveExpert(`/app/sessions/${id}/complete`);
  const bundle = await getSessionBundle(id);
  if (!bundle) notFound();
  const { session, member, exercises } = bundle;
  if (session.status === "completed") redirect(`/app/sessions/${id}`);
  const suggestions = await getExerciseNames();

  return (
    <>
      <h1 className="text-h1 mt-1">{member.display_name_or_code}</h1>
      <p className="text-body mt-1 text-muted">{formatDate(session.session_date)} 수업</p>
      <div className="mt-7">
        <CompleteForm
          action={completeSession.bind(null, session.id)}
          planned={exercises.map((e) => ({ id: e.id, name: e.exercise_name ?? "" }))}
          suggestions={suggestions}
          cancelHref={`/app/sessions/${session.id}`}
        />
      </div>
    </>
  );
}

export default function CompletePage({ params }: PageProps<"/app/sessions/[id]/complete">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">수업 완료</p>
      <Suspense fallback={<p className="text-body mt-2 text-muted">불러오는 중…</p>}>
        <Complete params={params} />
      </Suspense>
    </>
  );
}
