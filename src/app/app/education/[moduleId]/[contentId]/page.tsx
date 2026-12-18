import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, Chip } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { CONTENT_TYPE_LABELS, PROGRESS_LABELS, safeHttpsUrl, youtubeId, type EducationContent } from "@/lib/education";
import { getModuleWithContents, getProgressMap } from "@/lib/education-server";
import { formatDate, stageText, type Member } from "@/lib/members";
import { createClient } from "@/lib/supabase/server";
import { saveProgress } from "../../actions";
import { ProgressForm } from "./progress-form";

export const metadata: Metadata = { title: "교육 | MomFlow Pro" };

function Body({ content }: { content: EducationContent }) {
  const raw = content.body_or_url;
  if (content.content_type === "video") {
    const id = youtubeId(raw);
    if (id) {
      return (
        <div className="aspect-video w-full overflow-hidden rounded-box bg-ink">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
            title={content.title}
            className="h-full w-full"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
          />
        </div>
      );
    }
    return <Card><p className="text-body text-muted">영상이 곧 올라와요.</p></Card>;
  }
  if (content.content_type === "file") {
    const url = safeHttpsUrl(raw);
    return url ? (
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-button border border-sand bg-surface px-5 text-[15px] font-bold text-primary-dark">
        자료 열기 ↗
      </a>
    ) : (
      <Card><p className="text-body text-muted">자료가 곧 올라와요.</p></Card>
    );
  }
  if (!raw) return null;
  return <Card><p className="text-body whitespace-pre-wrap break-words">{raw}</p></Card>;
}

async function ContentView({ params }: { params: Promise<{ moduleId: string; contentId: string }> }) {
  const { moduleId, contentId } = await params;
  await requireActiveExpert(`/app/education/${moduleId}/${contentId}`);
  const data = await getModuleWithContents(moduleId);
  if (!data) notFound();
  const index = data.contents.findIndex((c) => c.id === contentId);
  if (index < 0) notFound();
  const content = data.contents[index];
  const next = data.contents[index + 1];
  const prevItem = data.contents[index - 1];

  const supabase = await createClient();
  const hasTask = Boolean(content.practice_task) || content.content_type === "task";
  const [progressMap, members, sessions] = await Promise.all([
    getProgressMap([content.id]),
    hasTask
      ? supabase.from("members").select("id, display_name_or_code, stage, pregnancy_week, postpartum_month").eq("status", "active").order("display_name_or_code").limit(300)
      : Promise.resolve({ data: [] }),
    hasTask
      ? supabase.from("sessions").select("id, session_date, members(display_name_or_code)").order("session_date", { ascending: false }).limit(30)
      : Promise.resolve({ data: [] }),
  ]);
  const progress = progressMap.get(content.id);
  const status = progress?.status ?? "not_started";

  const memberOptions = ((members.data ?? []) as Pick<Member, "id" | "display_name_or_code" | "stage" | "pregnancy_week" | "postpartum_month">[]).map((m) => ({
    id: m.id,
    label: `${m.display_name_or_code} · ${stageText(m)}`,
  }));
  const sessionOptions = ((sessions.data ?? []) as unknown as { id: string; session_date: string; members: { display_name_or_code: string } | { display_name_or_code: string }[] | null }[]).map((s) => {
    const m = Array.isArray(s.members) ? s.members[0] : s.members;
    return { id: s.id, label: `${formatDate(s.session_date)} · ${m?.display_name_or_code ?? ""}` };
  });
  // 연결된 회원이 비활성이라 목록에 없더라도 선택값은 보존한다
  if (progress?.linked_member_id && !memberOptions.some((m) => m.id === progress.linked_member_id)) {
    memberOptions.unshift({ id: progress.linked_member_id, label: "연결된 회원(비활성)" });
  }
  if (progress?.linked_session_id && !sessionOptions.some((s) => s.id === progress.linked_session_id)) {
    sessionOptions.unshift({ id: progress.linked_session_id, label: "연결된 수업" });
  }

  return (
    <>
      <Link href={`/app/education/${moduleId}`} className="text-sub inline-flex min-h-11 items-center font-medium text-primary-dark">
        ← {data.module.title}
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Chip>{CONTENT_TYPE_LABELS[content.content_type]}</Chip>
        <span className="text-sub font-medium text-muted">{index + 1} / {data.contents.length} · {PROGRESS_LABELS[status]}</span>
      </div>
      <h1 className="text-h1 mt-2 break-words">{content.title}</h1>

      <div className="mt-5"><Body content={content} /></div>

      {content.key_questions && (
        <section className="mt-7">
          <h2 className="text-section">핵심 질문</h2>
          <Card className="mt-3 bg-ivory"><p className="text-body whitespace-pre-wrap break-words">{content.key_questions}</p></Card>
        </section>
      )}

      {content.practice_task && (
        <section className="mt-7">
          <h2 className="text-section">적용 과제</h2>
          <Card className="mt-3 border-primary-light bg-primary-light">
            <p className="text-body whitespace-pre-wrap break-words">{content.practice_task}</p>
          </Card>
        </section>
      )}

      <section className="mt-7">
        <h2 className="text-section">내 기록</h2>
        <div className="mt-3">
          <ProgressForm
            action={saveProgress.bind(null, content.id)}
            status={status}
            defaults={{
              notes: progress?.notes ?? "",
              memberId: progress?.linked_member_id ?? "",
              sessionId: progress?.linked_session_id ?? "",
            }}
            hasTask={hasTask}
            members={memberOptions}
            sessions={sessionOptions}
          />
        </div>
        {progress?.linked_member_id && memberOptions.some((m) => m.id === progress.linked_member_id && !m.label.startsWith("연결된")) && (
          <Link href={`/app/members/${progress.linked_member_id}`} className="text-sub mt-3 inline-flex min-h-11 items-center font-medium text-primary-dark">연결한 회원 보기 →</Link>
        )}
        {progress?.linked_session_id && (
          <Link href={`/app/sessions/${progress.linked_session_id}`} className="text-sub mt-1 ml-0 flex min-h-11 items-center font-medium text-primary-dark">연결한 수업 보기 →</Link>
        )}
      </section>

      <nav className="mt-7 grid grid-cols-2 gap-2" aria-label="콘텐츠 이동">
        {prevItem ? (
          <Link href={`/app/education/${moduleId}/${prevItem.id}`} className="flex min-h-12 items-center rounded-button border border-sand bg-surface px-4 text-sub font-medium">← 이전</Link>
        ) : <span />}
        {next ? (
          <Link href={`/app/education/${moduleId}/${next.id}`} className="flex min-h-12 items-center justify-end rounded-button border border-sand bg-surface px-4 text-sub font-medium">다음 →</Link>
        ) : (
          <Link href={`/app/education/${moduleId}`} className="flex min-h-12 items-center justify-end rounded-button border border-sand bg-surface px-4 text-sub font-medium">목차로</Link>
        )}
      </nav>
    </>
  );
}

export default function ContentPage({ params }: PageProps<"/app/education/[moduleId]/[contentId]">) {
  return (
    <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
      <ContentView params={params} />
    </Suspense>
  );
}
