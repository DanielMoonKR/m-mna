import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Card, Chip, FormMessage } from "@/components/ui";
import { PUBLISH_LABELS, type PublishStatus } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_TYPE_LABELS, type ContentType } from "@/lib/education";
import { UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";
import { deleteModule, saveModule } from "../actions";
import { DeleteButton, ModuleForm } from "../forms";

const SAVED: Record<string, string> = {
  created: "모듈을 만들었어요. 콘텐츠를 추가해 보세요.",
  module: "모듈을 저장했어요.",
  content: "콘텐츠를 저장했어요.",
  content_deleted: "콘텐츠를 삭제했어요.",
};

async function ModuleDetail({ params, searchParams }: {
  params: Promise<{ moduleId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { moduleId } = await params;
  await requireAdmin(`/admin/education/${moduleId}`);
  if (!UUID_RE.test(moduleId)) notFound();
  const supabase = await createClient();
  const [{ data: mod }, { data: contents }] = await Promise.all([
    supabase.from("education_modules").select("id, title, summary, objectives, audience, publish_status, sort_order").eq("id", moduleId).maybeSingle(),
    supabase.from("education_contents").select("id, title, content_type, publish_status, sort_order").eq("module_id", moduleId).order("sort_order").order("created_at"),
  ]);
  if (!mod) notFound();
  const saved = (await searchParams).saved;
  const savedMessage = typeof saved === "string" ? SAVED[saved] : undefined;
  const list = (contents ?? []) as { id: string; title: string; content_type: ContentType; publish_status: PublishStatus; sort_order: number }[];

  return (
    <>
      <div className="flex items-center gap-2">
        <Chip tone={mod.publish_status === "published" ? "stage" : "caution"}>{PUBLISH_LABELS[mod.publish_status as PublishStatus]}</Chip>
      </div>
      <h1 className="text-h1 mt-2 break-words">{mod.title}</h1>
      {savedMessage && <div className="mt-5"><FormMessage tone="success">{savedMessage}</FormMessage></div>}

      <section className="mt-7">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-section">콘텐츠 {list.length}</h2>
          <ButtonLink href={`/admin/education/${mod.id}/contents/new`} className="min-h-11 px-4">+ 콘텐츠</ButtonLink>
        </div>
        {list.length === 0 ? (
          <Card className="mt-3"><p className="text-body text-muted">아직 콘텐츠가 없어요.</p></Card>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {list.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/education/${mod.id}/contents/${c.id}`} className="flex items-start justify-between gap-3 rounded-card border border-sand bg-surface p-4 hover:border-primary">
                  <div className="min-w-0">
                    <p className="text-caption text-muted">{c.sort_order} · {CONTENT_TYPE_LABELS[c.content_type]}</p>
                    <p className="text-[15px] font-bold break-words">{c.title}</p>
                  </div>
                  <Chip tone={c.publish_status === "published" ? "stage" : "caution"}>{PUBLISH_LABELS[c.publish_status]}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-9">
        <h2 className="text-section">모듈 정보</h2>
        <div className="mt-4">
          <ModuleForm
            action={saveModule.bind(null, mod.id)}
            defaults={{
              title: mod.title,
              summary: mod.summary ?? "",
              objectives: mod.objectives ?? "",
              audience: mod.audience ?? "",
              publish_status: mod.publish_status,
              sort_order: String(mod.sort_order),
            }}
            cancelHref="/admin/education"
            submitLabel="모듈 저장"
          />
        </div>
      </section>

      <section className="mt-7" aria-label="모듈 삭제">
        <DeleteButton
          action={deleteModule.bind(null, mod.id)}
          label="모듈 삭제"
          warning="콘텐츠와 강사들의 학습 기록이 함께 지워지고 되돌릴 수 없어요. 게시 중이면 먼저 비공개로 바꿔 주세요. 삭제할까요?"
        />
      </section>
      <Link href="/admin/education" className="text-sub mt-4 inline-flex min-h-11 items-center font-medium text-primary-dark">← 모듈 목록</Link>
    </>
  );
}

export default function AdminModulePage({ params, searchParams }: PageProps<"/admin/education/[moduleId]">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">교육 관리</p>
      <Suspense fallback={<p className="text-body mt-2 text-muted">불러오는 중…</p>}>
        <ModuleDetail params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
