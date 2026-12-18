# MomFlow Pro 운영 메모

> PRD 12.3 산출물(배포·롤백·백업·복구 메모)과 10.2 보안 요구사항, 개인정보 출시 전 필수 작업(docs/MEMORY.md)을 한곳에 모은 문서.
> 마지막 갱신: 2026-12-19 (Sprint 6)

## 1. 구성 한눈에 보기

| 항목 | 값 |
|------|----|
| 앱 | Next.js 16, Vercel 프로젝트 `momflow-pro` (팀 `momna7`) |
| 운영 주소 | https://momflow-pro.vercel.app (도메인 미정) |
| DB·인증 | Supabase 프로젝트 `MomFlow Pro` (`oetkskgbtofcoocabfnk`), 서울 리전, **Free 플랜** |
| 코드 | GitHub `DanielMoonKR/m-mna`, `main` 병합 시 Vercel 자동 배포 |
| 상태 확인 | `GET /api/health` → `{"app":"ok","supabase":"ok","database":"ok"}` |

## 2. 배포와 롤백

- **배포**: PR을 `main`에 병합하면 Vercel이 자동 배포한다. 병합 전 PR마다 미리보기 주소가 생긴다.
- **배포 확인**: Vercel 배포 성공 → `/api/health`가 모두 `ok`인지 확인.
- **롤백(앱)**: Vercel 대시보드 → Deployments → 직전 정상 배포의 `…` → **Instant Rollback**. 코드는 그 뒤 되돌리는 PR(revert)로 맞춘다.
- **DB 변경**: `supabase/migrations/`에 새 파일로만 추가하고, 운영 DB 적용은 사용자 승인 후에 한다. DB 변경은 앱 롤백으로 되돌아가지 않으므로, 컬럼 삭제처럼 되돌리기 어려운 변경은 (1) 앱이 더 이상 쓰지 않게 배포 → (2) 다음 배포에서 삭제, 두 단계로 나눈다.

## 3. 백업과 복구 (NFR-08)

### 현재 상태와 결정 필요
- Supabase **Free 플랜은 자동 백업이 없다**([Supabase 안내](https://supabase.com/kb/faqs/platform/free-plan-backups)). Free 프로젝트는 일주일 동안 사용이 없으면 일시 정지될 수도 있다.
- **추천: 실제 회원 정보를 받기 전(베타 초대 전)에 Pro 플랜으로 올린다.** 매일 자동 백업이 생기고 대시보드에서 복구할 수 있다([백업 문서](https://supabase.com/docs/guides/platform/backups)). 필요하면 PITR(특정 시각 복구)을 추가한다.
- 백업 파일을 GitHub나 개인 PC에 따로 쌓아 두지 않는다. 회원 건강 정보가 들어 있어 보관 장소가 늘어날수록 유출 위험과 파기 의무가 커진다.

### 복구 절차 (Pro 플랜 기준)
1. 장애·잘못된 삭제를 확인하면 먼저 앱 쓰기를 멈출지 판단한다(필요하면 Vercel에서 점검 안내 배포).
2. Supabase 대시보드 → Database → Backups에서 복구할 날짜를 고른다. 운영 DB에 바로 덮어쓰기 전에 **새 프로젝트로 복구(Restore to new project)** 해서 데이터를 먼저 확인하는 것을 기본으로 한다([새 프로젝트로 복구](https://supabase.com/docs/guides/platform/clone-project)).
3. 확인이 끝나면 운영 프로젝트를 복구하거나, 필요한 행만 옮긴다.
4. `/api/health`와 `supabase/tests/rls_check.sql`(권한 점검, 끝에 되돌림)을 실행해 권한이 그대로인지 확인한다.
5. 무엇을 언제 복구했는지 `docs/MEMORY.md`에 남긴다.

### 복구 테스트 (베타 전 1회, 이후 분기마다)
- [ ] Pro 플랜 전환
- [ ] 다음 날 백업이 생긴 것을 확인
- [ ] 새 프로젝트로 복구 → 테이블 수·행 수·RLS 정책이 같은지 확인 → 테스트 프로젝트 삭제
- [ ] 걸린 시간과 결과를 MEMORY에 기록

## 4. 자동 실행 작업 (pg_cron, 마이그레이션 `20261219010000_beta_hardening.sql`)

| 작업 | 시각(한국) | 하는 일 |
|------|-----------|---------|
| `retention-schedule-members` | 매일 03:10 | 마지막 수업 후 1년 지난 회원에 삭제 예정일(30일 뒤) 지정. 강사 앱에 '삭제 예정' 표시 |
| `retention-purge-members` | 매일 03:20 | 삭제 예정일이 지난 회원과 수업·운동·회고 삭제 (그 사이 새 수업이 있으면 취소) |
| `retention-purge-inquiries` | 매일 03:30 | 답변 완료 후 1년 지난 문의 삭제 |

- 결과는 `audit_events`에 건수만 남는다(`retention_scheduled`, `retention_purge`).
- 확인: `select jobname, schedule, active from cron.job;` / 최근 실행: `select * from cron.job_run_details order by start_time desc limit 10;`

## 5. 로그와 감사 기록 (NFR-07)

- 앱 오류는 Vercel 런타임 로그에 남는다. 코드는 오류 코드만 남기고 입력 내용·회원 정보는 남기지 않는다.
- 중요 변경·권한 변경·삭제는 `audit_events`에 행동 이름과 ID만 남는다. 앱에서 고치거나 지울 수 없고, 관리자만 조회한다.
- 관리자 화면 `/admin` 요약에 최근 30일 핵심 행동(PRD 13장 이벤트) 횟수와 사람 수가 보인다.
- 접속기록·감사 기록 보관: **최소 2년**(개인정보의 안전성 확보조치 기준). 자동 삭제 작업을 만들지 않는다.

## 6. 계정·키 관리 (내부관리계획 초안)

- [x] 개인정보 보호책임자 지정: 문재형 (2026-12-19). 공개 연락 이메일 jhmoon.biz5@gmail.com (처리방침 초안 반영)
- [ ] Supabase, Vercel, GitHub 계정 모두 **2단계 로그인** 켜기
- [ ] Supabase 대시보드 접근 인원을 최소로(현재 1명). 관리 키(service_role, secret)는 앱·저장소에 두지 않는다(현재 사용하지 않음)
- [ ] Supabase Auth → **유출된 비밀번호 차단(Leaked password protection)** 켜기 (보안 점검 권고. 플랜에 따라 Pro 필요)
- [ ] 퇴사·역할 변경 시 계정 권한 회수, 관리자 지정·해제는 DB에서만 하고 MEMORY에 기록
- 관리자도 회원·수업·회고·프로그램 기록은 볼 수 없다(RLS로 강제, Sprint 5 점검 통과).

## 7. 개인정보 유출 대응 절차

1. **인지 즉시**: 누가, 언제, 무엇을 알게 됐는지 기록한다. 원인 차단(키 교체, 계정 잠금, 배포 롤백)을 먼저 한다.
2. **범위 확인**: 어떤 테이블·몇 명의 정보인지 `audit_events`, Supabase 로그, Vercel 로그로 확인한다.
3. **신고(72시간 안)**: 건강 정보(민감정보)는 1건이라도 유출됐거나 유출이 의심되면 알게 된 때부터 72시간 안에 개인정보보호위원회·KISA(개인정보 포털 privacy.go.kr 또는 118)에 신고한다.
4. **통지**: 강사(위탁자)에게 즉시 알리고, 강사와 협의해 회원에게 유출 항목·시점·대응·문의처를 통지한다.
5. **재발 방지**: 원인과 조치를 MEMORY에 기록하고 필요한 코드·권한 변경을 PR로 올린다.

> 공개 자료 기반 정리이며 법률 자문이 아니다. 베타 전 개인정보 전문가 확인 필요(MEMORY 참고).

## 8. 베타 전 점검 목록 (Sprint 6)

- [x] 권한 점검 스크립트 전체 통과(`supabase/tests/rls_check.sql`)
- [x] 보안 헤더(CSP, 화면 끼워 넣기 차단 등), 오류 화면, 본문 바로가기·키보드 포커스 표시
- [x] 공개 화면 360px 가로 넘침 없음
- [x] 로그인 후 화면 360px 점검 (2026-12-19, 관리자 화면 제외)
- [ ] Pro 플랜 전환과 복구 테스트
- [ ] 개인정보 처리방침·이용약관 전문가 확인 후 게시 (초안: `docs/legal/`)
- [ ] 도메인 연결, 인증 메일 한국어화(SMTP)
- [ ] 2단계 로그인, 유출 비밀번호 차단
