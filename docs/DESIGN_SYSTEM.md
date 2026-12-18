# MomFlow Pro 디자인 시스템

MomFlow Pro는 산전·산후 운동 강사가 회원 관리, 수업 설계, 회고를 하는 모바일 우선 웹앱이다. 차분하고 신뢰감 있는 전문가 도구 톤을 유지한다. 귀여운 톤, 그라데이션, 광고·리워드형 요소는 쓰지 않는다.

> 이 파일을 코드 저장소 루트(또는 CLAUDE.md에서 참조)에 두면, 화면을 만들 때마다 같은 규칙이 적용된다.

## 기준 소스

- Figma: https://www.figma.com/design/4EATUXKnDlOcO1XDAU27DQ
  - `Moodboard · MomFlow Pro`, `Components · Home`, `Home · 강사용 (Mobile 390)`
  - 변수 컬렉션 `MomFlow Color`
- 이 문서와 Figma가 다르면 Figma 변수를 우선한다. 단 2026-12-18 키 컬러 변경(세이지 → 다홍)은 이 문서가 최신이며, Figma 변수 `MomFlow Color`는 아직 반영 전이다.

## 컬러 토큰 (의미당 한 색)

서비스 키 컬러는 **다홍(vermilion) #FC602A**로 고정한다 (2026-12-18 결정, 이전 세이지 그린 대체).

| 토큰 | HEX | Tailwind | 용도 |
|---|---|---|---|
| bg/ivory | #FAF6EE | `bg-ivory` | 앱 배경 (단색만) |
| surface/white | #FFFFFF | `bg-surface` | 카드 표면 |
| brand/primary | #FC602A | `primary` | 키 컬러. 기본 버튼 배경(흰 글씨), 그래픽 강조(진행 막대, 점, 아이콘, 활성·hover 테두리, 포커스 링), 빠른 기록 버튼 배경 |
| brand/primary-dark | #CC3400 | `primary-dark` | 강조 텍스트·링크, 활성 탭, 버튼 hover 배경 |
| brand/primary-light | #FFEDE4 | `primary-light` | 단계 칩·정보 카드·성공 안내 배경 |
| accent/caution | #F2A93B | `caution` | 주의 점·아이콘 |
| accent/caution-light | #FDF0D2 | `caution-light` | 주의·오류 배경 |
| accent/caution-dark | #8A5300 | `caution-dark` | 주의·오류 텍스트 |
| text/ink | #2E2D29 | `ink` | 본문 |
| text/muted | #7C776C | `muted` | 보조 텍스트 |
| line/sand | #E7E0D2 | `sand` | 구분선, 카드 테두리 |

- 다홍 = 브랜드·기본 행동·정상·완료, 앰버 = 주의·위험 신호·오류. 섞어 쓰지 않는다. 키 컬러가 붉은 계열이라 주의 색은 노란 기운의 앰버로 분리했다.
- 다홍 계열은 이 세 가지(primary, primary-dark, primary-light)만 쓴다. 임의 HEX, 그라데이션 금지.
- 대비(WCAG AA 4.5:1 기준, 검증값):
  - 기본 버튼은 레퍼런스 느낌을 살리려고 primary(#FC602A) 배경 + 흰 글씨 15 Bold를 쓴다(3.1:1, 사용자 결정 2026-12-18). 이 조합은 굵은 버튼 라벨에만 쓰고, 일반 크기 본문·작은 글씨는 primary 위에 올리지 않는다.
  - 텍스트로 쓰는 다홍은 primary-dark(#CC3400): 흰 배경 5.2:1, ivory 4.8:1, primary-light 4.6:1. primary(#FC602A)는 텍스트 색으로 쓰지 않는다.
  - caution-dark 텍스트: caution-light 배경 5.6:1.

```css
:root {
  --bg-ivory: #FAF6EE; --surface-white: #FFFFFF;
  --brand-primary: #FC602A; --brand-primary-dark: #CC3400; --brand-primary-light: #FFEDE4;
  --accent-caution: #F2A93B; --accent-caution-light: #FDF0D2; --accent-caution-dark: #8A5300;
  --text-ink: #2E2D29; --text-muted: #7C776C; --line-sand: #E7E0D2;
  --radius-card: 18px; --radius-button: 14px; --radius-box: 12px;
}
```

## 다크 모드 (2026-12-18 추가)

- 같은 토큰 이름에 어두운 값만 바꿔 넣는다. 화면 코드는 그대로 `bg-ivory`, `text-ink` 등 토큰 클래스를 쓴다. 다크 전용 HEX를 화면에 직접 쓰지 않는다.
- 적용 조건: 기기 시간 기준 **밤 9시~아침 7시**에 자동으로 다크(`<html data-theme="dark">`). 화면을 켜 둔 채 시간이 넘어가도 1분 안에 바뀐다. 규칙은 `src/lib/theme.ts`.
- Tailwind `dark:` 변형도 이 시간 규칙을 따른다(시스템 다크 설정이 아님). 필요할 때만 쓴다.

| 토큰 | 라이트 | 다크 | 비고 |
|---|---|---|---|
| bg/ivory | #FAF6EE | #1C1A17 | 따뜻한 검정 |
| surface/white | #FFFFFF | #26231F | 카드·입력칸 |
| brand/primary | #FC602A | #FC602A | 버튼 배경(흰 글씨) 그대로 |
| brand/primary-dark | #CC3400 | #FF8A5C | 강조 텍스트·링크·활성 탭. surface 대비 6.5:1 |
| brand/primary-light | #FFEDE4 | #3D2419 | 칩 배경. primary-dark 글씨 5.9:1 |
| accent/caution | #F2A93B | #F2A93B | |
| accent/caution-light | #FDF0D2 | #3A2C14 | |
| accent/caution-dark | #8A5300 | #F5C26B | 주의 텍스트. caution-light 대비 8.3:1 |
| text/ink | #2E2D29 | #F1ECE3 | |
| text/muted | #7C776C | #A8A196 | ivory 대비 6.4:1 |
| line/sand | #E7E0D2 | #3A352E | |

## 타이포그래피

- 코드: Pretendard (대체 Noto Sans KR). Figma: Noto Sans KR.
- H1 28 Bold, H2 20 Bold, 섹션 제목 18 Bold, 카드 제목 15~16 Bold, Body 16 Regular, 보조 13 Regular/Medium, 캡션·고지 12 Regular. 행간 140%.

## 간격·모양

- 4px 그리드. 화면 좌우 여백 24, 섹션 간격 28, 카드 내부 16, 요소 간격 8~12.
- 모서리: 카드 18, 버튼 14, 작은 박스 12, 칩 완전 둥근.
- 그림자는 떠 있는 빠른 기록 버튼에만. 카드는 1px line/sand 테두리.
- 터치 영역 최소 44×44. 모바일 기준 폭 390.

## 컴포넌트

- **StatTile**: 숫자(28 Bold) + 라벨(13 Medium muted). 주의 지표는 caution-light 배경 + caution-dark 숫자.
- **Chip/Stage**: primary-light 배경, primary-dark 텍스트 (산전 24주, 산후 8주).
- **Chip/Caution**: caution-light 배경, caution-dark 텍스트 (허리 통증).
- **ClassCard**: 시간(primary-dark) + 수업명 + 꺾쇠, 메타, 칩 줄, ivory 배경의 수업 전 브리핑.
- **MemberAlertRow**: 아바타 40 + 이름·단계 + 주의 메모(caution-dark) + 앰버 점.
- **Button/Primary**: primary 배경(hover는 primary-dark), 흰 글씨 15 Bold, 높이 48 이상. 보조 버튼은 흰 배경 + sand 테두리.
- **Quick add**: 우하단 다홍(primary) 알약 버튼 "+ 빠른 기록", 글씨는 text/ink, 탭 바 위 16px.
- **Tab bar**: 홈, 회원, 수업, 회고. 활성은 primary-dark, 비활성은 muted.
- 아이콘: Lucide 스타일 라인 아이콘, stroke 2, 24px.

## UX 원칙 (레퍼런스 출처)

1. 홈 최상단에 핵심 숫자 1~3개를 크게 (캐시워크)
2. 회원 상세는 고정 카테고리 탭: 단계 / 컨디션 / 금기·주의 / 수업 기록 / 변화 (삼성헬스)
3. 어디서든 빠른 기록 (삼성헬스)
4. 큰 글씨, 넉넉한 터치 영역, 한 화면 한 작업 (손목닥터9988)
5. 임신 주수·산후 경과는 단계 색 띠·타임라인으로 (여성생리달력)
6. 지표는 숫자 + 증감(▲▼) 카드, 추이 그래프 스타일 통일 (인바디)
7. 알림·강조는 예외 상황에만
8. 건강 정보 화면 하단에 "참고용이며 의료 진단을 대체하지 않습니다" 고지

## 검토 체크리스트

- [ ] 배경은 ivory 단색인가
- [ ] 다홍과 앰버를 의미대로만 썼는가
- [ ] primary(#FC602A) 위 흰 글씨는 굵은 버튼 라벨에만 썼는가
- [ ] 다홍 텍스트는 primary-dark로 썼는가
- [ ] 텍스트 대비가 충분한가
- [ ] 터치 영역 44px 이상인가
- [ ] 한 화면에 주요 작업이 하나인가
- [ ] 건강 정보 고지가 있는가
