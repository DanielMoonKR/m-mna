import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, Card, Chip, FormMessage, inputStyles } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import {
  formatDate,
  likePattern,
  MEMBER_FILTERS,
  stageText,
  type Member,
  type MemberFilter,
} from "@/lib/members";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "회원 | MomFlow Pro" };

type ListMember = Pick<
  Member,
  "id" | "display_name_or_code" | "stage" | "pregnancy_week" | "postpartum_month" | "goals" | "status" | "last_session_date" | "deletion_scheduled_on"
>;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function filterHref(filter: MemberFilter, q: string) {
  const sp = new URLSearchParams();
  if (filter !== "active") sp.set("filter", filter);
  if (q) sp.set("q", q);
  const s = sp.toString();
  return s ? `/app/members?${s}` : "/app/members";
}

async function MemberList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireActiveExpert("/app/members");
  const sp = await searchParams;
  const q = first(sp.q).trim().slice(0, 50);
  const rawFilter = first(sp.filter);
  const filter: MemberFilter = MEMBER_FILTERS.some((f) => f.value === rawFilter) ? (rawFilter as MemberFilter) : "active";
  const deleted = first(sp.deleted) === "1";

  const supabase = await createClient();
  let query = supabase
    .from("members")
    .select("id, display_name_or_code, stage, pregnancy_week, postpartum_month, goals, status, last_session_date, deletion_scheduled_on")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (filter === "inactive") query = query.eq("status", "inactive");
  else {
    query = query.eq("status", "active");
    if (filter === "prenatal" || filter === "postpartum") query = query.eq("stage", filter);
  }
  if (q) query = query.ilike("display_name_or_code", likePattern(q));

  const { data, error } = await query;
  const members = (data ?? []) as ListMember[];

  return (
    <>
      {deleted && <div className="mt-5"><FormMessage tone="success">회원 기록을 삭제했어요.</FormMessage></div>}

      <form action="/app/members" method="get" role="search" className="mt-5 flex gap-2">
        {filter !== "active" && <input type="hidden" name="filter" value={filter} />}
        <label htmlFor="q" className="sr-only">표시명·회원 코드 검색</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="표시명·회원 코드 검색" maxLength={50} className={inputStyles} />
        <button type="submit" className="min-h-12 shrink-0 rounded-button border border-sand bg-surface px-4 text-[15px] font-bold text-ink hover:bg-ivory">
          검색
        </button>
      </form>

      <nav aria-label="회원 필터" className="mt-3 flex gap-2 overflow-x-auto">
        {MEMBER_FILTERS.map((f) => {
          const active = f.value === filter;
          return (
            <Link
              key={f.value}
              href={filterHref(f.value, q)}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 whitespace-nowrap items-center rounded-full border px-4 text-sub font-medium ${
                active ? "border-primary-dark bg-primary-light text-primary-dark" : "border-sand bg-surface text-muted"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      <section className="mt-5" aria-label="회원 목록">
        {error ? (
          <FormMessage tone="error">회원 목록을 불러오지 못했어요. 새로고침해 주세요.</FormMessage>
        ) : members.length === 0 ? (
          <EmptyState q={q} filter={filter} />
        ) : (
          <ul className="flex flex-col gap-2">
            {members.map((m) => (
              <li key={m.id}>
                <Link href={`/app/members/${m.id}`} className="block rounded-card border border-sand bg-surface p-4 hover:border-primary">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-[16px] font-bold text-ink">{m.display_name_or_code}</p>
                    <Chip>{stageText(m)}</Chip>
                  </div>
                  {m.goals && <p className="text-sub mt-1.5 line-clamp-1 text-muted">목표 · {m.goals}</p>}
                  <p className="text-caption mt-1.5 text-muted">
                    {m.last_session_date ? `최근 수업 ${formatDate(m.last_session_date)}` : "아직 수업 기록 없음"}
                  </p>
                  {m.deletion_scheduled_on && (
                    <p className="text-caption mt-1.5 font-medium text-caution-dark">
                      {formatDate(m.deletion_scheduled_on)} 삭제 예정
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function EmptyState({ q, filter }: { q: string; filter: MemberFilter }) {
  if (q) {
    return <Card><p className="text-body text-muted">‘{q}’에 맞는 회원이 없어요.</p></Card>;
  }
  if (filter === "inactive") {
    return <Card><p className="text-body text-muted">비활성 회원이 없어요.</p></Card>;
  }
  if (filter !== "active") {
    return <Card><p className="text-body text-muted">이 단계의 회원이 없어요.</p></Card>;
  }
  return (
    <Card className="text-center">
      <p className="text-section">첫 회원을 등록해 보세요</p>
      <p className="text-sub mt-1.5 text-muted">회원을 등록하면 수업 설계와 회고를 회원별로 이어서 기록할 수 있어요.</p>
      <ButtonLink href="/app/members/new" className="mt-4 w-full">회원 추가</ButtonLink>
    </Card>
  );
}

export default function MembersPage({ searchParams }: PageProps<"/app/members">) {
  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-h1">회원</h1>
        <ButtonLink href="/app/members/new" className="min-h-11 px-4">+ 회원 추가</ButtonLink>
      </div>
      <Suspense fallback={<p className="text-body mt-5 text-muted">불러오는 중…</p>}>
        <MemberList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
