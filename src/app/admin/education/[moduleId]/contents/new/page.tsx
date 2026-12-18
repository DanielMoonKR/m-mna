import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";
import { saveContent } from "../../../actions";
import { ContentForm } from "../../../forms";

async function NewContent({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  await requireAdmin(`/admin/education/${moduleId}/contents/new`);
  if (!UUID_RE.test(moduleId)) notFound();
  const supabase = await createClient();
  const { data: mod } = await supabase.from("education_modules").select("id, title").eq("id", moduleId).maybeSingle();
  if (!mod) notFound();
  const { count } = await supabase.from("education_contents").select("id", { count: "exact", head: true }).eq("module_id", moduleId);
  return (
    <>
      <h1 className="text-h1 mt-1">새 콘텐츠</h1>
      <p className="text-body mt-2 break-words text-muted">{mod.title}</p>
      <div className="mt-6">
        <ContentForm
          action={saveContent.bind(null, mod.id, null)}
          defaults={{ content_type: "article", title: "", body_or_url: "", key_questions: "", practice_task: "", publish_status: "draft", sort_order: String((count ?? 0) + 1) }}
          cancelHref={`/admin/education/${mod.id}`}
          submitLabel="콘텐츠 만들기"
        />
      </div>
    </>
  );
}

export default function NewContentPage({ params }: PageProps<"/admin/education/[moduleId]/contents/new">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">교육 관리</p>
      <Suspense fallback={<p className="text-body mt-2 text-muted">불러오는 중…</p>}>
        <NewContent params={params} />
      </Suspense>
    </>
  );
}
