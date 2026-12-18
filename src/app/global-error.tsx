"use client";

// 루트 레이아웃까지 실패했을 때의 마지막 화면. 전역 CSS가 없으므로 최소한의 인라인 스타일만 쓴다.
// 색은 디자인 토큰 값과 같게 둔다(globals.css를 불러올 수 없음).
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#faf6ee", color: "#2e2d29" }}>
        <title>잠시 문제가 생겼어요 | MomFlow Pro</title>
        <main style={{ maxWidth: 480, margin: "0 auto", padding: "64px 24px" }}>
          <h1 style={{ fontSize: 22 }}>잠시 문제가 생겼어요</h1>
          <p style={{ color: "#7c776c", lineHeight: 1.5 }}>
            인터넷 연결을 확인하고 다시 시도해 주세요. 저장하던 내용이 있다면 저장되지 않았을 수 있어요.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ minHeight: 48, padding: "0 20px", borderRadius: 14, border: 0, background: "#fc602a", color: "#fff", fontWeight: 700, fontSize: 15 }}
          >
            다시 시도
          </button>
        </main>
      </body>
    </html>
  );
}
