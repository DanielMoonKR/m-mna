import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

// 배포 확인용 주소.
// - supabase: Supabase에 접속되는지 (주소·공개 키가 맞는지)
// - database: DB 테이블(마이그레이션)이 준비됐는지
// 개인정보는 다루지 않는다(공개 교육 모듈 테이블만 조회).
export async function GET() {
  await connection(); // 요청마다 새로 확인

  let env;
  try {
    env = getSupabaseEnv();
  } catch {
    return Response.json(
      { app: "ok", supabase: "환경변수 없음", database: "확인 불가" },
      { status: 503 },
    );
  }

  let supabase = "ok";
  try {
    const res = await fetch(`${env.url}/auth/v1/health`, {
      headers: { apikey: env.publishableKey },
      cache: "no-store",
    });
    if (!res.ok) supabase = `연결 실패 (${res.status})`;
  } catch {
    supabase = "연결 실패";
  }

  const client = createClient(env.url, env.publishableKey, {
    auth: { persistSession: false },
  });
  const { error } = await client.from("education_modules").select("id").limit(1);
  const database = error ? "테이블 준비 안 됨" : "ok";

  const healthy = supabase === "ok" && database === "ok";
  return Response.json(
    { app: "ok", supabase, database },
    { status: healthy ? 200 : 503 },
  );
}
