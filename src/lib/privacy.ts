// 개인정보 관련 안내 문구. 회원 등록·메모 화면(Sprint 2~3)에서 사용한다.
// 법률 검토 후 최종 문구로 바꾼다.

/** 메모 입력칸 아래에 항상 보여줄 안내 */
export const MEMO_SENSITIVE_INFO_NOTICE =
  "진단명, 복용 중인 약, 실명, 연락처는 적지 마세요. 수업에 필요한 관찰만 간단히 기록해 주세요.";

/** 회원 등록 시 받아야 하는 동의 (둘 다 필수, 각각 날짜 기록) */
export const MEMBER_CONSENT_ITEMS = {
  general: "개인정보 수집·이용에 동의받았어요",
  health: "건강정보(임신 주수, 산후 경과, 불편감) 처리에 별도로 동의받았어요",
} as const;

/** 회원 기록 보관 기간 안내 */
export const MEMBER_RETENTION_NOTICE =
  "회원 기록은 마지막 수업 후 1년이 지나면 삭제 예정으로 안내되고, 30일 뒤 삭제돼요. 그 사이 수업을 기록하면 삭제가 취소돼요.";

/** 산후 개월 수 입력 상한 (DB 제약과 같게 유지) */
export const POSTPARTUM_MONTH_MAX = 60;

/** 동의를 받은 방식 (DB enum consent_method와 같게 유지) */
export const CONSENT_METHOD_LABELS = {
  paper: "서면",
  electronic: "전자(문자·앱·이메일 등)",
  other: "기타",
} as const;
