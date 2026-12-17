# MomFlow Pro (mômna)

산전·산후 운동 전문가를 위한 회원 관리 · 수업 설계 · 회고 웹앱입니다.
기준 문서는 PRD(`docs/PRD.md`)이며, 지금은 **Sprint 0(앱 기반)** 단계입니다.

## 기술 구성

| 영역 | 사용 기술 |
|------|-----------|
| 앱 | Next.js (App Router) + TypeScript |
| 화면 스타일 | Tailwind CSS v4 + MomFlow 디자인 토큰 (`src/app/globals.css`) |
| 글꼴 | Pretendard (대체: Noto Sans KR) |
| DB · 로그인 | Supabase (PostgreSQL + Auth, 서울 리전) |
| 배포 | Vercel (팀 `momna7`), GitHub 연결 자동 배포 |

## 폴더 구조

```
src/app/                 화면과 API
  page.tsx               시작 화면 (Sprint 0 임시)
  api/health/route.ts    배포 확인용 주소 (/api/health)
  globals.css            디자인 토큰 (색상·글꼴·모서리)
  fonts/                 Pretendard 글꼴 파일
src/lib/supabase/        Supabase 연결 코드 (브라우저용 / 서버용)
supabase/migrations/     DB 테이블·권한(RLS) 정의
supabase/tests/          권한 점검 스크립트 (실행 후 자동으로 되돌림)
```

## 로컬에서 실행하기

1. Node.js 20 이상을 설치합니다.
2. 패키지를 설치합니다: `npm install`
3. `.env.example`을 `.env.local`로 복사하고 값을 채웁니다.
   값은 Supabase 대시보드 > Project Settings > API에서 확인합니다.
4. 개발 서버를 켭니다: `npm run dev` → http://localhost:3000
5. 연결 확인: http://localhost:3000/api/health 에서 `{"app":"ok","supabase":"ok","database":"ok"}`가 보이면 정상입니다.
   `database`가 "테이블 준비 안 됨"이면 DB 마이그레이션이 아직 적용되지 않은 상태입니다.

## 환경변수

| 이름 | 설명 |
|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 주소 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase 공개 키 (`sb_publishable_...`) |

- 접속 정보는 코드에 쓰지 않고 환경변수로만 넣습니다.
- `service_role`(secret) 키는 앱에 넣지 않습니다. 필요해지면 서버 전용 변수로만 추가합니다.
- 배포 환경 값은 Vercel 프로젝트 설정 > Environment Variables에서 관리합니다.

## 데이터베이스

마이그레이션 파일: `supabase/migrations/`

| 테이블 | 내용 |
|--------|------|
| `profiles` | 강사·관리자 프로필 (가입 시 자동 생성, 기본 역할은 강사) |
| `members` | 회원 (일반 개인정보 동의 + 건강정보 동의, 각각 날짜 필수) |
| `sessions` | 수업 |
| `session_exercises` | 수업 운동 항목 |
| `reflections` | 회고 (수업당 0~1개) |
| `programs`, `program_versions` | 프로그램과 버전 이력 |
| `education_modules`, `education_contents`, `education_progress` | 교육 모듈·콘텐츠·진도 |
| `contact_inquiries` | 홈페이지 문의 |
| `audit_events` | 변경·접속 기록 (민감 본문 저장 금지, 앱에서 수정·삭제 불가, 최소 2년 보관) |

### 권한 원칙 (RLS)

- 모든 테이블에 RLS가 켜져 있습니다. 강사는 **자기 데이터만** 보고 고칠 수 있습니다.
- 다른 강사의 회원으로 수업·회고를 만들 수 없도록 DB에서 막습니다.
- 관리자 권한은 앱에서 바꿀 수 없고 **DB에서만** 지정합니다.
- 관리자도 회원·수업·회고 같은 건강 기록은 볼 수 없습니다.
- 방문자는 게시된 교육 조회와 문의 등록만 가능합니다.

### 개인정보 원칙

- 회원 등록 시 **일반 개인정보 동의**와 **건강정보(민감정보) 동의**를 따로 받고, 각각 동의 날짜를 저장합니다. 하나라도 없으면 DB가 저장을 거부합니다.
- 산후 개월 수는 최대 60개월까지만 입력할 수 있습니다.
- 메모 칸에는 진단명·복용 약·실명·연락처를 적지 않도록 안내합니다(`src/lib/privacy.ts`).
- 회원 등록 시 동의를 받은 **방식**(서면/전자/기타)도 함께 기록합니다.
- 회원 기록은 **마지막 수업 후 1년**(수업이 없으면 등록일 후 1년)이 지나면 강사에게 삭제 예정을 알리고 **30일 뒤 삭제**합니다. 그 사이 새 수업을 기록하면 삭제가 취소됩니다.
  - 삭제 예정 지정: `select private.schedule_member_deletions();`
  - 예정일 지난 기록 삭제: `select private.purge_expired_members();` (수업·회고도 함께 삭제, 감사 로그에는 건수만 기록)
  - 매일 자동 실행 설정은 Sprint 6에서 합니다.
- 강사가 탈퇴(계정 삭제)하면 그 강사의 회원 기록은 전부 삭제됩니다.
- 변경·접속 기록(`audit_events`)은 앱에서 고치거나 지울 수 없고, 최소 2년 보관합니다.

### 관리자 지정 방법 (DB에서만)

Supabase 대시보드 > SQL Editor에서 실행합니다.

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = '관리자이메일@example.com');
```

### 권한 점검

`supabase/tests/rls_check.sql`을 SQL Editor에서 실행하면 가짜 강사 2명으로 데이터 격리를 확인하고 모두 되돌립니다.
마지막에 `모든 권한 점검 통과`가 나오면 정상입니다.

### 가입 정책 (베타)

베타 기간에는 **초대받은 강사만** 가입합니다.
Supabase 대시보드 > Authentication > Sign In / Providers에서 **Allow new users to sign up**을 끄고,
Authentication > Users > Invite user로 강사를 초대합니다.

## 배포

- `main` 브랜치에 병합되면 Vercel이 자동으로 배포합니다.
- PR을 올리면 PR마다 미리보기(스테이징) 주소가 자동으로 생깁니다.
- 배포 상태 확인: 배포 주소 뒤에 `/api/health`를 붙여 열어 봅니다.

## 명령어

| 명령 | 설명 |
|------|------|
| `npm run dev` | 개발 서버 |
| `npm run build` | 배포용 빌드 |
| `npm run start` | 빌드 결과 실행 |
| `npm run lint` | 코드 검사 |

## 라이선스 메모

Pretendard 글꼴은 SIL Open Font License 1.1을 따릅니다.
