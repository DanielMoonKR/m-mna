"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getSupabaseEnv } from "@/lib/supabase/env";

// Supabase 기본 메일(초대·비밀번호 재설정)의 링크는 로그인 토큰을 주소의 # 뒤에 담아 돌려보낸다.
// 서버는 # 뒤를 볼 수 없으므로 브라우저에서 읽어 로그인 쿠키로 저장한다.
const NEXT_BY_TYPE: Record<string, string> = {
  invite: "/set-password?mode=invite",
  recovery: "/set-password?mode=recovery",
};

export function CallbackHandler() {
  const router = useRouter();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.hash.slice(1));
    // 토큰이 주소창·방문 기록에 남지 않도록 바로 지운다.
    window.history.replaceState(null, "", window.location.pathname);

    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const type = params.get("type") ?? "";

    if (!accessToken || !refreshToken) {
      router.replace("/login?error=link_expired");
      return;
    }

    const { url, publishableKey } = getSupabaseEnv();
    const supabase = createBrowserClient(url, publishableKey, {
      isSingleton: false,
      auth: { detectSessionInUrl: false },
    });

    supabase.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) {
          setFailed(true);
          router.replace("/login?error=link_expired");
          return;
        }
        router.replace(NEXT_BY_TYPE[type] ?? "/app");
        router.refresh();
      });
  }, [router]);

  return (
    <p className="text-body text-muted" role="status">
      {failed ? "링크를 확인하지 못했어요. 로그인 화면으로 이동해요." : "확인하는 중…"}
    </p>
  );
}
