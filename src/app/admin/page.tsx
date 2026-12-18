import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/ui";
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
  return (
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
