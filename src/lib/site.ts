// 사이트 공통 설정.

/**
 * 검색엔진 노출 여부.
 * 결정(2026-12-17): 베타 전에는 주소를 아는 사람만 들어오도록 검색 노출을 막는다.
 * 정식 문구·사진이 준비되면 true로 바꾼다.
 */
export const SITE_INDEXABLE = false;

export const SITE_NAV = [
  { href: "/about", label: "MomFlow Pro 소개" },
  { href: "/education", label: "교육 프로그램" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "문의" },
] as const;

/** 지금 버전의 이용약관·개인정보 처리방침 표시용 버전 (동의 기록에 함께 남긴다) */
export const TERMS_VERSION = "beta-2026-12";

/** 온보딩 선택지 (PRD 검토 A4 추천값) */
export const DISCIPLINE_OPTIONS = ["필라테스", "요가", "PT·웨이트", "기타"] as const;
export const EXPERIENCE_OPTIONS = ["1년 미만", "1~3년", "3~5년", "5년 이상"] as const;

/** 문의 유형 */
export const INQUIRY_TYPES = [
  { value: "beta", label: "베타 참여" },
  { value: "education", label: "교육 프로그램" },
  { value: "service", label: "서비스 이용" },
  { value: "partnership", label: "제휴·협업" },
  { value: "other", label: "기타" },
] as const;

/** 로그인 후 이동할 주소가 앱 안쪽인지 확인 (외부 주소로 보내는 공격 방지) */
export function safeAppPath(value: unknown, fallback = "/app"): string {
  if (typeof value !== "string") return fallback;
  // /app(강사 앱)과 /admin(관리자)만 허용
  if (!/^\/(app|admin)(\/|\?|#|$)/.test(value)) return fallback;
  if (value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

/** 비밀번호 최소 길이 (Supabase 설정의 최소 길이보다 같거나 길게) */
export const PASSWORD_MIN = 8;
