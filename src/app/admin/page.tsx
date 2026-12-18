import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/ui";
import { daysAgoIso, METRIC_EVENTS } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function Summary() {
  await requireAdmin("/admin");
  const supabase = await createClient();
  const [modules, published, newInquiries, experts] = await Promise.all([
    supabase.from("education_modules").select("id", { count: "exact", head: true }),
    supabase.from("education_modules").select("id", { count: "exact", head: true }).eq("publish_status", "published"),
    supabase.from("contact_inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);
  const tiles = [
    { href: "/admin/education", label: "교육 모듈", value: `${published.count ?? 0} / ${modules.count ?? 0}`, sub: "게시 / 전체", caution: false },
    { href: "/admin/inquiries", label: "새 문의", value: String(newInquiries.count ?? 0), sub: "확인 필요", caution: (newInquiries.count ?? 0) > 0 },
    { href: "/admin/experts", label: "활성 계정", value: String(experts.count ?? 0), sub: "강사·관리자", caution: false },
  ];
  // 최근 30일 핵심 행동 (PRD 13장). 행동 이름과 사람 수만 센다
  const since = daysAgoIso(30);
  const { data: events, error: eventsError } = await supabase
    .from("audit_events")
    .select("action, actor_id")
    .gte("created_at", since)
    .limit(10000);
  const metrics = METRIC_EVENTS.map((m) => {
    const rows = (events ?? []).filter((e) => (m.actions as readonly string[]).includes(e.action as string));
    return { ...m, count: rows.length, people: new Set(rows.map((r) => r.actor_id)).size };
  });

  return (
    <>
    <section className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label="요약">
      {tiles.map((t) => (
        <Link key={t.href} href={t.href}>
          <Card className={`hover:border-primary ${t.caution ? "border-caution-light bg-caution-light" : ""}`}>
            <p className="text-sub font-medium text-muted">{t.label}</p>
            <p className={`text-h1 mt-1 ${t.caution ? "text-caution-dark" : ""}`}>{t.value}</p>
            <p className="text-caption text-muted">{t.sub}</p>
          </Card>
        </Link>
      ))}
    </section>
    <section className="mt-8" aria-labelledby="metrics-title">
      <h2 id="metrics-title" className="text-section">최근 30일 핵심 행동</h2>
      <p className="text-sub mt-1 text-muted">횟수와 행동한 사람 수만 세요. 회원 정보는 들어 있지 않아요.</p>
      {eventsError ? (
        <Card className="mt-3"><p className="text-body text-muted">지표를 불러오지 못했어요.</p></Card>
      ) : (
        <Card className="mt-3 p-0">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-sand text-caption text-muted">
                <th scope="col" className="px-4 py-2 font-medium">행동</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">횟수</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">사람</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((m) => (
                <tr key={m.key} className="border-b border-sand last:border-0">
                  <th scope="row" className="px-4 py-2.5 text-sub font-medium">{m.label}</th>
                  <td className="px-4 py-2.5 text-right text-sub tabular-nums">{m.count}</td>
                  <td className="px-4 py-2.5 text-right text-sub tabular-nums text-muted">{m.people}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </section>
    </>
  );
}

export default function AdminHome() {
  return (
    <>
      <h1 className="text-h1">운영 요약</h1>
      <p className="text-body mt-2 text-muted">회원의 건강 기록은 관리자 화면에 보이지 않아요. 운영에 필요한 정보만 다뤄요.</p>
      <Suspense fallback={<p className="text-body mt-6 text-muted">불러오는 중…</p>}>
        <Summary />
      </Suspense>
    </>
  );
}
