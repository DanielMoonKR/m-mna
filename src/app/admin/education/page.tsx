import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, Card, Chip, FormMessage } from "@/components/ui";
import { PUBLISH_LABELS, type PublishStatus } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Row = {
  id: string;
  title: string;
  publish_status: PublishStatus;
  sort_order: number;
  education_contents: { publish_status: PublishStatus }[];
};

async function ModuleList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin("/admin/education");
  const sp = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("education_modules")
    .select("id, title, publish_status, sort_order, education_contents(publish_status)")
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error("교육 모듈을 불러오지 못했어요.");
  const modules = (data ?? []) as Row[];

  return (
    <>
      {sp.saved === "deleted" && <div className="mt-5"><FormMessage tone="success">모듈을 삭제했어요.</FormMessage></div>}
      {modules.length === 0 ? (
        <Card className="mt-5"><p className="text-body text-muted">아직 모듈이 없어요.</p></Card>
      ) : (
        <ul className="mt-5 flex flex-col gap-2">
          {modules.map((m) => {
            const published = m.education_contents.filter((c) => c.publish_status === "published").length;
            return (
              <li key={m.id}>
                <Link href={`/admin/education/${m.id}`} className="block rounded-card border border-sand bg-surface p-4 hover:border-primary">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[16px] font-bold break-words">{m.title}</p>
                    <Chip tone={m.publish_status === "published" ? "stage" : "caution"}>{PUBLISH_LABELS[m.publish_status]}</Chip>
                  </div>
                  <p className="text-caption mt-1.5 text-muted">순서 {m.sort_order} · 콘텐츠 {m.education_contents.length}개 (게시 {published})</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function AdminEducationPage({ searchParams }: PageProps<"/admin/education">) {
  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-h1">교육 관리</h1>
        <ButtonLink href="/admin/education/new" className="min-h-11 px-4">+ 새 모듈</ButtonLink>
      </div>
      <p className="text-body mt-2 text-muted">초안으로 만들고, 확인한 뒤 게시해요. 게시한 모듈은 강사 앱과 공개 교육 소개에 보여요.</p>
      <Suspense fallback={<p className="text-body mt-5 text-muted">불러오는 중…</p>}>
        <ModuleList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
