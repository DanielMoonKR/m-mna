import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FormMessage } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { formatDate } from "@/lib/members";
import { REFLECTION_FIELDS } from "@/lib/sessions";
import { getSessionBundle } from "@/lib/sessions-server";
import { saveReflection } from "../../actions";
import { ReflectionForm } from "./reflection-form";

export const metadata: Metadata = { title: "회고 | MomFlow Pro" };

async function Reflection({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  await requireActiveExpert(`/app/sessions/${id}/reflection`);
  const bundle = await getSessionBundle(id);
  if (!bundle) notFound();
  const { session, member, reflection } = bundle;
  // 회고는 완료한 수업에만 쓴다 (PRD 검토 C4)
  if (session.status !== "completed") redirect(`/app/sessions/${id}`);
  const justCompleted = (await searchParams).completed === "1";

  const defaults: Record<string, string> = {};
  for (const f of REFLECTION_FIELDS) defaults[f.key] = reflection?.[f.key] ?? "";

  return (
    <>
      <h1 className="text-h1 mt-1">{member.display_name_or_code}</h1>
      <p className="text-body mt-1 text-muted">{formatDate(session.session_date)} 수업</p>
      {justCompleted && (
        <div className="mt-5">
          <FormMessage tone="success">수업을 완료했어요. 기억이 생생할 때 짧게 회고를 남겨 보세요.</FormMessage>
        </div>
      )}
      <div className="mt-7">
        <ReflectionForm action={saveReflection.bind(null, session.id)} defaults={defaults} cancelHref={`/app/sessions/${session.id}`} />
      </div>
    </>
  );
}

export default function ReflectionPage({ params, searchParams }: PageProps<"/app/sessions/[id]/reflection">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">회고</p>
      <Suspense fallback={<p className="text-body mt-2 text-muted">불러오는 중…</p>}>
        <Reflection params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
