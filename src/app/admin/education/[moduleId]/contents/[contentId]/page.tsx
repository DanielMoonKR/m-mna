import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";
import { deleteContent, saveContent } from "../../../actions";
import { ContentForm, DeleteButton } from "../../../forms";

async function EditContent({ params }: { params: Promise<{ moduleId: string; contentId: string }> }) {
  const { moduleId, contentId } = await params;
  await requireAdmin(`/admin/education/${moduleId}/contents/${contentId}`);
  if (!UUID_RE.test(moduleId) || !UUID_RE.test(contentId)) notFound();
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("education_contents")
    .select("id, module_id, title, content_type, body_or_url, key_questions, practice_task, publish_status, sort_order")
    .eq("id", contentId)
    .eq("module_id", moduleId)
    .maybeSingle();
  if (!c) notFound();
  return (
    <>
      <h1 className="text-h1 mt-1 break-words">{c.title}</h1>
      <div className="mt-6">
        <ContentForm
          action={saveContent.bind(null, moduleId, contentId)}
          defaults={{
            content_type: c.content_type,
            title: c.title,
            body_or_url: c.body_or_url ?? "",
            key_questions: c.key_questions ?? "",
            practice_task: c.practice_task ?? "",
            publish_status: c.publish_status,
            sort_order: String(c.sort_order),
          }}
          cancelHref={`/admin/education/${moduleId}`}
          submitLabel="콘텐츠 저장"
        />
      </div>
      <section className="mt-7" aria-label="콘텐츠 삭제">
        <DeleteButton
          action={deleteContent.bind(null, moduleId, contentId)}
          label="콘텐츠 삭제"
          warning="강사들의 이 콘텐츠 학습 기록이 함께 지워지고 되돌릴 수 없어요. 게시 중이면 먼저 비공개로 바꿔 주세요. 삭제할까요?"
        />
      </section>
      <Link href={`/admin/education/${moduleId}`} className="text-sub mt-4 inline-flex min-h-11 items-center font-medium text-primary-dark">← 모듈로</Link>
    </>
  );
}

export default function EditContentPage({ params }: PageProps<"/admin/education/[moduleId]/contents/[contentId]">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">교육 관리 · 콘텐츠</p>
      <Suspense fallback={<p className="text-body mt-2 text-muted">불러오는 중…</p>}>
        <EditContent params={params} />
      </Suspense>
    </>
  );
}
