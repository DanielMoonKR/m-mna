import "server-only";

import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentExpert = {
  id: string;
  email: string | null;
  displayName: string;
  discipline: string | null;
  experienceBand: string | null;
  role: "expert" | "admin";
  status: "active" | "inactive";
  /** 온보딩(표시 이름·지도 분야·경력)을 마쳤는지 */
  onboarded: boolean;
};

/** 로그인한 사용자를 확인한다. 없으면 null. 토큰은 getClaims로 검증한다. */
export async function getCurrentExpert(): Promise<CurrentExpert | null> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, discipline, experience_band, role, status")
    .eq("id", claims.sub)
    .maybeSingle();
  if (!profile) return null;

  return {
    id: profile.id,
    email: typeof claims.email === "string" ? claims.email : null,
    displayName: profile.display_name,
    discipline: profile.discipline,
    experienceBand: profile.experience_band,
    role: profile.role,
    status: profile.status,
    onboarded: Boolean(profile.display_name && profile.discipline && profile.experience_band),
  };
}

/** /app 화면용: 로그인하지 않았으면 로그인 화면으로 보낸다. */
export async function requireExpert(nextPath = "/app"): Promise<CurrentExpert> {
  const expert = await getCurrentExpert();
  if (!expert) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return expert;
}

/**
 * 회원·수업 화면용: 로그인 + 활성 계정 + 온보딩 완료를 확인한다.
 * 비활성 계정은 앱 홈(안내 문구)으로, 온보딩 전이면 프로필 설정으로 보낸다.
 */
export async function requireActiveExpert(nextPath = "/app"): Promise<CurrentExpert> {
  const expert = await requireExpert(nextPath);
  if (expert.status !== "active") redirect("/app");
  if (!expert.onboarded) redirect("/app/onboarding");
  return expert;
}

/**
 * /admin 화면용: 로그인 + 활성 관리자만. 관리자가 아니면 화면이 없는 것처럼 404.
 * 실제 데이터 보호는 DB RLS(private.is_admin)가 한다.
 */
export async function requireAdmin(nextPath = "/admin"): Promise<CurrentExpert> {
  const user = await requireExpert(nextPath);
  if (user.role !== "admin" || user.status !== "active") notFound();
  return user;
}
