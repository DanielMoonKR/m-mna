import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

// 배포 확인용: 앱이 켜져 있고 Supabase DB에 연결되는지 알려준다.
// 개인정보는 다루지 않는다(공개 교육 모듈 개수만 조회).
export async function GET() {
  await connection(); // 요청마다 새로 확인

  let env;
  try {
    env = getSupabaseEnv();
  } catch {
    return Response.json(
      { app: "ok", supabase: "환경변수 없음" },
      { status: 503 },
    );
  }

  const supabase = createClient(env.url, env.publishableKey, {
    auth: { persistSession: false },
  });
  const { error } = await supabase
    .from("education_modules")
    .select("id", { count: "exact", head: true });

  if (error) {
    return Response.json(
      { app: "ok", supabase: "연결 실패", detail: error.code ?? "unknown" },
      { status: 503 },
    );
  }
  return Response.json({ app: "ok", supabase: "ok" });
}
