// Supabase 접속 정보는 환경변수로만 받는다. 코드에 값을 직접 쓰지 않는다.
// NEXT_PUBLIC_ 값은 브라우저에 공개돼도 되는 값(프로젝트 주소, 공개 키)만 넣는다.
// 데이터 보호는 DB의 RLS 정책이 담당한다.
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Supabase 환경변수가 없습니다. .env.example을 참고해 NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 설정하세요.",
    );
  }

  return { url, publishableKey };
}
