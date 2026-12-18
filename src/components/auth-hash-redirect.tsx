"use client";

import { useEffect } from "react";

// 초대 메일은 Site URL(홈)로 돌아오므로, 주소 # 뒤에 로그인 토큰이나 링크 오류가 있으면
// /auth/callback으로 그대로 넘긴다. 다른 경우에는 아무것도 하지 않는다.
export function AuthHashRedirect() {
  useEffect(() => {
    const hash = window.location.hash;
    if (window.location.pathname === "/auth/callback") return;
    if (hash.includes("access_token=")) {
      window.location.replace(`/auth/callback${hash}`);
    } else if (hash.includes("error_code=")) {
      window.history.replaceState(null, "", window.location.pathname);
      window.location.replace("/login?error=link_expired");
    }
  }, []);
  return null;
}
