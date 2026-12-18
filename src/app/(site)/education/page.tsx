import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink, Card, Chip } from "@/components/ui";
import { CONTENT_TYPE_LABELS, MODULE_COLUMNS, type ContentType, type EducationModule } from "@/lib/education";
import { getSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "교육 프로그램 | mômna" };

// 공개 교육 소개 (WEB-03). 게시된 모듈의 소개만 보여 주고, 본문·영상·과제는 로그인 후 (PRD 검토 D2).
async function PublishedModules() {
  await connection();
  const env = getSupabaseEnv();
  const supabase = createClient(env.url, env.publishableKey, { auth: { persistSession: false } });
  const [modules, contents] = await Promise.all([
    supabase.from("education_modules").select(MODULE_COLUMNS).order("sort_order").order("created_at"),
    supabase.from("education_contents").select("module_id, content_type"),
  ]);

  if (modules.error) {
    return <Card><p className="text-body text-muted">교육 정보를 불러오지 못했어요. 잠시 후 다시 확인해 주세요.</p></Card>;
  }
  const list = (modules.data ?? []) as EducationModule[];
  if (list.length === 0) {
    return (
      <Card>
        <Chip>준비 중</Chip>
        <h2 className="text-section mt-3">첫 교육을 준비하고 있어요</h2>
        <p className="text-sub mt-2 text-muted">준비가 끝나면 이곳에 과정을 안내해 드려요.</p>
      </Card>
    );
  }

  const types = (contents.data ?? []) as { module_id: string; content_type: ContentType }[];
  return (
    <ul className="flex flex-col gap-4">
      {list.map((m) => {
        const mine = types.filter((t) => t.module_id === m.id);
        const kinds = [...new Set(mine.map((t) => CONTENT_TYPE_LABELS[t.content_type]))];
        return (
          <li key={m.id}>
            <Card>
              <div className="flex flex-wrap gap-2">
                <Chip>{mine.length}개 구성</Chip>
              </div>
              <h2 className="text-section mt-3">{m.title}</h2>
              {m.summary && <p className="text-sub mt-2 whitespace-pre-wrap text-muted">{m.summary}</p>}
              <dl className="mt-3 grid gap-3 text-sub">
                {m.audience && (
                  <div>
                    <dt className="font-bold text-ink">대상</dt>
                    <dd className="text-muted">{m.audience}</dd>
                  </div>
                )}
                {m.objectives && (
                  <div>
                    <dt className="font-bold text-ink">학습 목표</dt>
                    <dd className="text-muted">
                      <ul className="list-disc pl-5">
                        {m.objectives.split("\n").filter(Boolean).map((o) => <li key={o}>{o}</li>)}
                      </ul>
                    </dd>
                  </div>
                )}
                {kinds.length > 0 && (
                  <div>
                    <dt className="font-bold text-ink">학습 방식</dt>
                    <dd className="text-muted">{kinds.join(" + ")} (로그인 후 이용)</dd>
                  </div>
                )}
              </dl>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

export default function EducationPage() {
  return (
    <>
      <PageIntro eyebrow="교육 프로그램" title="현장에 바로 적용하는 교육">
        짧은 학습, 핵심 질문, 적용 과제로 구성해 배운 내용을 다음 수업에서 바로 써 볼 수 있어요.
      </PageIntro>

      <section className="mx-auto w-full max-w-3xl px-6 pb-14">
        <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
          <PublishedModules />
        </Suspense>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/contact?type=education">교육 문의하기</ButtonLink>
          <ButtonLink href="/login?next=/app/education" variant="secondary">강사 로그인 후 학습하기</ButtonLink>
        </div>
      </section>
    </>
  );
}
