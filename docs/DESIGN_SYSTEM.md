# MomFlow Pro 디자인 시스템

MomFlow Pro는 산전·산후 운동 강사가 회원 관리, 수업 설계, 회고를 하는 모바일 우선 웹앱이다. 차분하고 신뢰감 있는 전문가 도구 톤을 유지한다. 귀여운 톤, 그라데이션, 광고·리워드형 요소는 쓰지 않는다.

> 이 파일을 코드 저장소 루트(또는 CLAUDE.md에서 참조)에 두면, 화면을 만들 때마다 같은 규칙이 적용된다.

## 기준 소스

- Figma: https://www.figma.com/design/4EATUXKnDlOcO1XDAU27DQ
  - `Moodboard · MomFlow Pro`, `Components · Home`, `Home · 강사용 (Mobile 390)`
  - 변수 컬렉션 `MomFlow Color`
- 이 문서와 Figma가 다르면 Figma 변수를 우선한다.

## 컬러 토큰 (의미당 한 색)

| 토큰 | HEX | 용도 |
|---|---|---|
| bg/ivory | #FAF6EE | 앱 배경 (단색만) |
| surface/white | #FFFFFF | 카드 표면 |
| brand/sage | #7F9C7B | 정상·완료 상태 |
| brand/sage-dark | #566F53 | 기본 버튼, 강조 텍스트, 활성 탭 |
| brand/sage-light | #E3EBDF | 단계 칩·정보 카드 배경 |
| accent/coral | #EE8A72 | 주의 점, 빠른 기록 버튼 배경 |
| accent/coral-light | #FCE3DB | 주의 배경 |
| accent/coral-dark | #B4513A | 주의 텍스트 (코랄 위 흰 글씨 금지) |
| text/ink | #2E2D29 | 본문 |
| text/muted | #7C776C | 보조 텍스트 |
| line/sand | #E7E0D2 | 구분선, 카드 테두리 |

- 세이지 = 정상·완료·기본 행동, 코랄 = 주의·위험 신호·빠른 기록. 섞어 쓰지 않는다.
- 코랄 배경 위 텍스트는 text/ink, 연한 코랄 위 텍스트는 accent/coral-dark. 본문 대비 WCAG AA(4.5:1) 이상.

```css
:root {
  --bg-ivory: #FAF6EE; --surface-white: #FFFFFF;
  --brand-sage: #7F9C7B; --brand-sage-dark: #566F53; --brand-sage-light: #E3EBDF;
  --accent-coral: #EE8A72; --accent-coral-light: #FCE3DB; --accent-coral-dark: #B4513A;
  --text-ink: #2E2D29; --text-muted: #7C776C; --line-sand: #E7E0D2;
  --radius-card: 18px; --radius-button: 14px; --radius-box: 12px;
}
```

## 타이포그래피

- 코드: Pretendard (대체 Noto Sans KR). Figma: Noto Sans KR.
- H1 28 Bold, H2 20 Bold, 섹션 제목 18 Bold, 카드 제목 15~16 Bold, Body 16 Regular, 보조 13 Regular/Medium, 캡션·고지 12 Regular. 행간 140%.

## 간격·모양

- 4px 그리드. 화면 좌우 여백 24, 섹션 간격 28, 카드 내부 16, 요소 간격 8~12.
- 모서리: 카드 18, 버튼 14, 작은 박스 12, 칩 완전 둥근.
- 그림자는 떠 있는 빠른 기록 버튼에만. 카드는 1px line/sand 테두리.
- 터치 영역 최소 44×44. 모바일 기준 폭 390.

## 컴포넌트

- **StatTile**: 숫자(28 Bold) + 라벨(13 Medium muted). 주의 지표는 coral-light 배경 + coral-dark 숫자.
- **Chip/Stage**: sage-light 배경, sage-dark 텍스트 (산전 24주, 산후 8주).
- **Chip/Caution**: coral-light 배경, coral-dark 텍스트 (허리 통증).
- **ClassCard**: 시간(sage-dark) + 수업명 + 꺾쇠, 메타, 칩 줄, ivory 배경의 수업 전 브리핑.
- **MemberAlertRow**: 아바타 40 + 이름·단계 + 주의 메모(coral-dark) + 코랄 점.
- **Button/Primary**: sage-dark 배경, 흰 글씨 15 Bold, 높이 48 이상. 보조 버튼은 흰 배경 + sand 테두리.
- **Quick add**: 우하단 코랄 알약 버튼 "+ 빠른 기록", 탭 바 위 16px.
- **Tab bar**: 홈, 회원, 수업, 회고. 활성은 sage-dark, 비활성은 muted.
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
- [ ] 세이지와 코랄을 의미대로만 썼는가
- [ ] 텍스트 대비가 충분한가
- [ ] 터치 영역 44px 이상인가
- [ ] 한 화면에 주요 작업이 하나인가
- [ ] 건강 정보 고지가 있는가
