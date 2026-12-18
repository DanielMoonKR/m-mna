import { Suspense } from "react";
import { Card, Chip } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { koreaDate } from "@/lib/programs";
import { createClient } from "@/lib/supabase/server";
import { ExpertStatusToggle } from "../admin-controls";

type Row = {
  id: string;
  display_name: string;
  email: string | null;
  role: "expert" | "admin";
  status: "active" | "inactive";
  created_at: string;
  last_sign_in_at: string | null;
  member_count: number;
};

async function ExpertList() {
  const me = await requireAdmin("/admin/experts");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_experts");
  if (error) throw new Error("계정 목록을 불러오지 못했어요.");
  const rows = (data ?? []) as Row[];
  if (rows.length === 0) return <Card className="mt-5"><p className="text-body text-muted">계정이 없어요.</p></Card>;
  return (
    <ul className="mt-5 flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.id}>
          <Card className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-[15px] font-bold break-words">{r.display_name || "(이름 미입력)"}</p>
                {r.role === "admin" && <Chip>관리자</Chip>}
                {r.status === "inactive" && <Chip tone="caution">비활성</Chip>}
              </div>
              <p className="text-sub mt-0.5 break-all text-muted">{r.email}</p>
              <p className="text-caption mt-1 text-muted">
                가입 {koreaDate(r.created_at)} · 최근 로그인 {r.last_sign_in_at ? koreaDate(r.last_sign_in_at) : "없음"} · 회원 {r.member_count}명
              </p>
            </div>
            {r.role !== "admin" && r.id !== me.id && <ExpertStatusToggle id={r.id} status={r.status} />}
          </Card>
        </li>
      ))}
    </ul>
  );
}

export default function AdminExpertsPage() {
  return (
    <>
      <h1 className="text-h1">전문가 계정</h1>
      <p className="text-body mt-2 text-muted">비활성 계정은 로그인은 되지만 회원·수업·프로그램 기능을 쓸 수 없어요. 회원 건강 기록은 여기서 볼 수 없어요. 관리자 지정은 DB에서만 해요.</p>
      <Suspense fallback={<p className="text-body mt-5 text-muted">불러오는 중…</p>}>
        <ExpertList />
      </Suspense>
    </>
  );
}
