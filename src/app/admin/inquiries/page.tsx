import Link from "next/link";
import { Suspense } from "react";
import { Card, Chip } from "@/components/ui";
import { INQUIRY_LABELS, isInquiryStatus, type InquiryStatus } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { InquiryStatusForm } from "../admin-controls";

type Row = {
  id: string;
  name: string;
  email: string;
  inquiry_type: string;
  message: string;
  status: InquiryStatus;
  created_at: string;
};

async function InquiryList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin("/admin/inquiries");
  const sp = await searchParams;
  const filter = isInquiryStatus(sp.status) ? sp.status : null;
  const supabase = await createClient();
  let query = supabase
    .from("contact_inquiries")
    .select("id, name, email, inquiry_type, message, status, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (filter) query = query.eq("status", filter);
  const { data, error } = await query;
  if (error) throw new Error("문의를 불러오지 못했어요.");
  const rows = (data ?? []) as Row[];

  return (
    <>
      <div className="mt-5 flex flex-wrap gap-2" aria-label="상태로 거르기">
        {[{ value: null, label: "전체" }, ...(Object.entries(INQUIRY_LABELS) as [InquiryStatus, string][]).map(([value, label]) => ({ value, label }))].map((t) => {
          const active = filter === t.value;
          return (
            <Link
              key={t.label}
              href={t.value ? `/admin/inquiries?status=${t.value}` : "/admin/inquiries"}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sub font-medium ${active ? "border-primary-dark bg-primary-light text-primary-dark" : "border-sand bg-surface text-muted"}`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
      {rows.length === 0 ? (
        <Card className="mt-4"><p className="text-body text-muted">문의가 없어요.</p></Card>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Card className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold break-words">{r.name} <span className="text-sub font-medium text-muted">· {r.inquiry_type}</span></p>
                    <a href={`mailto:${r.email}`} className="text-sub break-all text-primary-dark underline">{r.email}</a>
                  </div>
                  <Chip tone={r.status === "new" ? "caution" : "stage"}>{INQUIRY_LABELS[r.status]}</Chip>
                </div>
                <p className="text-body whitespace-pre-wrap break-words">{r.message}</p>
                <p className="text-caption text-muted">{new Date(r.created_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" })}</p>
                <InquiryStatusForm id={r.id} status={r.status} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AdminInquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  return (
    <>
      <h1 className="text-h1">문의</h1>
      <p className="text-body mt-2 text-muted">홈페이지 문의 폼으로 들어온 내용이에요. 답변은 메일로 보내고 상태를 바꿔 주세요. 답변 완료 후 1년이 지나면 지워요.</p>
      <Suspense fallback={<p className="text-body mt-5 text-muted">불러오는 중…</p>}>
        <InquiryList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
