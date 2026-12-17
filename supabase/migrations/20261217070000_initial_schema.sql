-- =====================================================================
-- MomFlow Pro 초기 스키마 (Sprint 0)
-- 기준: PRD 9장 데이터 모델, 10장 권한·개인정보
--
-- 핵심 원칙
-- 1. 모든 테이블에 RLS를 켠다. 강사는 자기 데이터만 보고 고칠 수 있다.
-- 2. 관리자 권한(role)은 DB에서만 지정한다. 앱 사용자는 role/status를 바꿀 수 없다.
-- 3. 회원은 일반 개인정보 동의와 건강정보(민감정보) 동의를 각각 받고, 동의 날짜가 있어야만 저장된다.
-- 4. 관리자도 회원·수업·회고 같은 강사의 건강 기록에는 접근하지 않는다.
-- 5. 감사 로그에는 민감한 본문을 복사하지 않는다(메타데이터만). 최소 2년 보관.
-- 6. 회원 기록은 마지막 수업 후 1년이 지나면 강사에게 알리고 30일 뒤 삭제한다.
--    강사가 탈퇴(계정 삭제)하면 그 강사의 회원 기록은 전부 삭제된다(cascade).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 내부 함수용 스키마 (Data API로 노출되지 않음)
-- ---------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- 열거형
-- ---------------------------------------------------------------------
create type public.user_role as enum ('expert', 'admin');
create type public.account_status as enum ('active', 'inactive');
create type public.member_stage as enum ('prenatal', 'postpartum', 'other');
create type public.record_status as enum ('active', 'inactive');
create type public.session_status as enum ('draft', 'scheduled', 'completed');
create type public.exercise_actual_status as enum ('planned', 'done', 'modified', 'skipped');
create type public.program_status as enum ('active', 'archived');
create type public.publish_status as enum ('draft', 'published', 'hidden');
create type public.content_type as enum ('article', 'video', 'file', 'task');
create type public.progress_status as enum ('not_started', 'in_progress', 'completed');
create type public.inquiry_status as enum ('new', 'in_progress', 'closed');
create type public.consent_method as enum ('paper', 'electronic', 'other');

-- ---------------------------------------------------------------------
-- 공통: updated_at 자동 갱신
-- ---------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- =====================================================================
-- profiles: 강사/관리자 프로필 (auth.users 1:1)
-- =====================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 50),
  role public.user_role not null default 'expert',
  discipline text check (char_length(discipline) <= 100),
  experience_band text check (char_length(experience_band) <= 50),
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is '강사/관리자 프로필. role과 status는 DB(관리자 SQL)에서만 변경.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- 가입(초대 수락) 시 프로필 자동 생성. role은 항상 expert로 시작.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(left(new.raw_user_meta_data ->> 'display_name', 50), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 권한 확인 함수 (RLS 안에서 재귀 없이 쓰기 위해 security definer)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and status = 'active'
  );
$$;

create or replace function private.is_active_expert()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and status = 'active'
  );
$$;

revoke all on function private.is_admin() from public, anon;
revoke all on function private.is_active_expert() from public, anon;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_active_expert() to authenticated;
revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.set_updated_at() from public, anon, authenticated;

alter table public.profiles enable row level security;

create policy "profiles: 본인 조회" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: 관리자 전체 조회" on public.profiles
  for select to authenticated
  using ((select private.is_admin()));

create policy "profiles: 본인 수정" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 열 단위 권한: 앱에서는 이름·분야·경력만 고칠 수 있다(role, status 변경 불가).
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, discipline, experience_band) on public.profiles to authenticated;

-- =====================================================================
-- members: 회원 (강사 1:N)
-- =====================================================================
create table public.members (
  id uuid primary key default gen_random_uuid(),
  owner_expert_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  display_name_or_code text not null
    check (char_length(display_name_or_code) between 1 and 50),
  stage public.member_stage not null,
  pregnancy_week smallint check (pregnancy_week between 1 and 42),
  postpartum_month smallint check (postpartum_month between 0 and 60),
  goals text check (char_length(goals) <= 2000),
  exercise_history text check (char_length(exercise_history) <= 2000),
  member_reported_notes text check (char_length(member_reported_notes) <= 2000),
  coach_notes text check (char_length(coach_notes) <= 2000),
  status public.record_status not null default 'active',
  -- 동의 기록 필수: 두 가지 동의(true)와 각각의 동의 날짜가 없으면 저장되지 않는다.
  general_consent_given boolean not null check (general_consent_given = true),
  general_consent_date date not null check (general_consent_date <= current_date + 1),
  general_consent_method public.consent_method not null,
  health_consent_given boolean not null check (health_consent_given = true),
  health_consent_date date not null check (health_consent_date <= current_date + 1),
  health_consent_method public.consent_method not null,
  -- 보관 기간 계산용: 마지막 수업 날짜 (sessions 트리거가 자동 갱신)
  last_session_date date,
  -- 삭제 예정일: 보관 기간이 지나면 시스템이 '오늘 + 30일'로 정하고 강사에게 알린다
  deletion_scheduled_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- sessions에서 (회원, 강사) 짝을 강제하기 위한 키
  unique (id, owner_expert_id)
);
comment on table public.members is '강사가 관리하는 회원. 가명/코드 사용 권장. 일반·건강정보 동의 여부와 날짜 필수. 마지막 수업 후 1년 뒤 삭제 대상.';
comment on column public.members.member_reported_notes is '회원이 직접 표현한 불편감·컨디션. 진단명·복용 약·실명·연락처 입력 금지.';
comment on column public.members.coach_notes is '강사의 관찰·메모. 진단명·복용 약·실명·연락처 입력 금지.';
comment on column public.members.general_consent_given is '개인정보 수집·이용 일반 동의';
comment on column public.members.health_consent_given is '건강정보(민감정보) 처리 별도 동의';
comment on column public.members.last_session_date is '마지막 수업 날짜. 보관 기간(마지막 수업 후 1년) 계산용';
comment on column public.members.general_consent_method is '일반 동의를 받은 방식(서면/전자/기타)';
comment on column public.members.health_consent_method is '건강정보 동의를 받은 방식(서면/전자/기타)';
comment on column public.members.deletion_scheduled_on is '삭제 예정일. 강사 화면에 안내하고, 이 날이 지나면 삭제. 새 수업이 생기면 취소됨';

create index members_owner_idx on public.members (owner_expert_id);

create trigger members_set_updated_at
  before update on public.members
  for each row execute function private.set_updated_at();

alter table public.members enable row level security;

create policy "members: 본인 회원 조회" on public.members
  for select to authenticated
  using (owner_expert_id = (select auth.uid()));

create policy "members: 본인 회원 등록" on public.members
  for insert to authenticated
  with check (owner_expert_id = (select auth.uid()) and (select private.is_active_expert()));

create policy "members: 본인 회원 수정" on public.members
  for update to authenticated
  using (owner_expert_id = (select auth.uid()))
  with check (owner_expert_id = (select auth.uid()));

create policy "members: 본인 회원 삭제" on public.members
  for delete to authenticated
  using (owner_expert_id = (select auth.uid()));

-- =====================================================================
-- sessions: 수업
-- =====================================================================
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  member_id uuid not null,
  session_date date not null,
  status public.session_status not null default 'draft',
  pre_session_condition text check (char_length(pre_session_condition) <= 2000),
  member_feedback text check (char_length(member_feedback) <= 2000),
  observation_points text check (char_length(observation_points) <= 2000),
  goal text check (char_length(goal) <= 2000),
  strategy text check (char_length(strategy) <= 2000),
  actual_notes text check (char_length(actual_notes) <= 4000),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 다른 강사의 회원으로 수업을 만들 수 없도록 (회원, 강사) 짝을 강제
  foreign key (member_id, expert_id)
    references public.members (id, owner_expert_id) on delete cascade,
  unique (id, expert_id),
  check ((status = 'completed') = (completed_at is not null))
);

create index sessions_expert_date_idx on public.sessions (expert_id, session_date desc);
create index sessions_member_idx on public.sessions (member_id);

create trigger sessions_set_updated_at
  before update on public.sessions
  for each row execute function private.set_updated_at();

-- 회원의 마지막 수업 날짜 자동 갱신 (보관 기간 계산용)
create or replace function private.refresh_member_last_session()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  for target in
    select distinct m from unnest(array[
      case when tg_op in ('INSERT', 'UPDATE') then new.member_id end,
      case when tg_op in ('UPDATE', 'DELETE') then old.member_id end
    ]) as m where m is not null
  loop
    update public.members m
    set last_session_date = x.last_date,
        -- 새 수업으로 보관 기간이 다시 늘어나면 삭제 예정을 취소
        deletion_scheduled_on = case
          when x.last_date >= current_date - interval '1 year' then null
          else m.deletion_scheduled_on end
    from (select max(session_date) as last_date
          from public.sessions where member_id = target) x
    where m.id = target;
  end loop;
  return null;
end;
$$;
revoke all on function private.refresh_member_last_session() from public, anon, authenticated;

create trigger sessions_refresh_member_last_session
  after insert or update of session_date, member_id or delete on public.sessions
  for each row execute function private.refresh_member_last_session();

alter table public.sessions enable row level security;

create policy "sessions: 본인 수업 조회" on public.sessions
  for select to authenticated
  using (expert_id = (select auth.uid()));

create policy "sessions: 본인 수업 등록" on public.sessions
  for insert to authenticated
  with check (expert_id = (select auth.uid()) and (select private.is_active_expert()));

create policy "sessions: 본인 수업 수정" on public.sessions
  for update to authenticated
  using (expert_id = (select auth.uid()))
  with check (expert_id = (select auth.uid()));

create policy "sessions: 본인 수업 삭제" on public.sessions
  for delete to authenticated
  using (expert_id = (select auth.uid()));

-- =====================================================================
-- session_exercises: 수업 운동 항목 (수업 1:N)
-- =====================================================================
create table public.session_exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  sort_order integer not null default 0,
  exercise_name text not null check (char_length(exercise_name) between 1 and 100),
  purpose text check (char_length(purpose) <= 1000),
  selection_reason text check (char_length(selection_reason) <= 1000),
  dosage_note text check (char_length(dosage_note) <= 500),
  cueing_note text check (char_length(cueing_note) <= 1000),
  alternative_note text check (char_length(alternative_note) <= 1000),
  actual_status public.exercise_actual_status not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index session_exercises_session_idx on public.session_exercises (session_id, sort_order);

create trigger session_exercises_set_updated_at
  before update on public.session_exercises
  for each row execute function private.set_updated_at();

alter table public.session_exercises enable row level security;

create policy "session_exercises: 본인 수업 항목 전체" on public.session_exercises
  for all to authenticated
  using (exists (
    select 1 from public.sessions s
    where s.id = session_id and s.expert_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.sessions s
    where s.id = session_id and s.expert_id = (select auth.uid())
  ));

-- =====================================================================
-- reflections: 회고 (수업 1:0..1)
-- =====================================================================
create table public.reflections (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique,
  expert_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  member_response text check (char_length(member_response) <= 2000),
  observed_response text check (char_length(observed_response) <= 2000),
  plan_vs_actual text check (char_length(plan_vs_actual) <= 2000),
  effective_choices text check (char_length(effective_choices) <= 2000),
  keep_next_time text check (char_length(keep_next_time) <= 2000),
  change_next_time text check (char_length(change_next_time) <= 2000),
  check_next_time text check (char_length(check_next_time) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (session_id, expert_id)
    references public.sessions (id, expert_id) on delete cascade
);

create index reflections_expert_idx on public.reflections (expert_id);

create trigger reflections_set_updated_at
  before update on public.reflections
  for each row execute function private.set_updated_at();

alter table public.reflections enable row level security;

create policy "reflections: 본인 회고 조회" on public.reflections
  for select to authenticated
  using (expert_id = (select auth.uid()));

create policy "reflections: 본인 회고 등록" on public.reflections
  for insert to authenticated
  with check (expert_id = (select auth.uid()));

create policy "reflections: 본인 회고 수정" on public.reflections
  for update to authenticated
  using (expert_id = (select auth.uid()))
  with check (expert_id = (select auth.uid()));

create policy "reflections: 본인 회고 삭제" on public.reflections
  for delete to authenticated
  using (expert_id = (select auth.uid()));

-- =====================================================================
-- programs / program_versions: 프로그램과 버전 이력
-- =====================================================================
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  owner_expert_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  purpose text check (char_length(purpose) <= 2000),
  audience_tags text[] not null default '{}',
  status public.program_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index programs_owner_idx on public.programs (owner_expert_id);

create trigger programs_set_updated_at
  before update on public.programs
  for each row execute function private.set_updated_at();

alter table public.programs enable row level security;

create policy "programs: 본인 프로그램 조회" on public.programs
  for select to authenticated
  using (owner_expert_id = (select auth.uid()));

create policy "programs: 본인 프로그램 등록" on public.programs
  for insert to authenticated
  with check (owner_expert_id = (select auth.uid()) and (select private.is_active_expert()));

create policy "programs: 본인 프로그램 수정" on public.programs
  for update to authenticated
  using (owner_expert_id = (select auth.uid()))
  with check (owner_expert_id = (select auth.uid()));

create policy "programs: 본인 프로그램 삭제" on public.programs
  for delete to authenticated
  using (owner_expert_id = (select auth.uid()));

create table public.program_versions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  version_no integer not null check (version_no >= 1),
  content_json jsonb not null default '{}'::jsonb,
  change_note text check (char_length(change_note) <= 1000),
  created_at timestamptz not null default now(),
  unique (program_id, version_no)
);

alter table public.program_versions enable row level security;

-- 버전은 이력이므로 조회·추가만 허용 (수정 불가). 삭제는 프로그램 삭제 시 함께.
create policy "program_versions: 본인 프로그램 버전 조회" on public.program_versions
  for select to authenticated
  using (exists (
    select 1 from public.programs p
    where p.id = program_id and p.owner_expert_id = (select auth.uid())
  ));

create policy "program_versions: 본인 프로그램 버전 추가" on public.program_versions
  for insert to authenticated
  with check (exists (
    select 1 from public.programs p
    where p.id = program_id and p.owner_expert_id = (select auth.uid())
  ));

-- =====================================================================
-- education_modules / education_contents: 교육 (관리자 관리, 게시본만 공개)
-- =====================================================================
create table public.education_modules (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  summary text check (char_length(summary) <= 2000),
  objectives text check (char_length(objectives) <= 2000),
  audience text check (char_length(audience) <= 500),
  sort_order integer not null default 0,
  publish_status public.publish_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger education_modules_set_updated_at
  before update on public.education_modules
  for each row execute function private.set_updated_at();

alter table public.education_modules enable row level security;

create policy "education_modules: 게시된 모듈 공개 조회" on public.education_modules
  for select to anon, authenticated
  using (publish_status = 'published');

create policy "education_modules: 관리자 전체" on public.education_modules
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create table public.education_contents (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.education_modules (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  content_type public.content_type not null,
  body_or_url text check (char_length(body_or_url) <= 20000),
  key_questions text check (char_length(key_questions) <= 2000),
  practice_task text check (char_length(practice_task) <= 2000),
  sort_order integer not null default 0,
  publish_status public.publish_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index education_contents_module_idx on public.education_contents (module_id, sort_order);

create trigger education_contents_set_updated_at
  before update on public.education_contents
  for each row execute function private.set_updated_at();

alter table public.education_contents enable row level security;

create policy "education_contents: 게시된 콘텐츠 공개 조회" on public.education_contents
  for select to anon, authenticated
  using (
    publish_status = 'published'
    and exists (
      select 1 from public.education_modules m
      where m.id = module_id and m.publish_status = 'published'
    )
  );

create policy "education_contents: 관리자 전체" on public.education_contents
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- =====================================================================
-- education_progress: 강사별 교육 진도
-- =====================================================================
create table public.education_progress (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  content_id uuid not null references public.education_contents (id) on delete cascade,
  status public.progress_status not null default 'not_started',
  notes text check (char_length(notes) <= 4000),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (expert_id, content_id)
);

create index education_progress_content_idx on public.education_progress (content_id);

create trigger education_progress_set_updated_at
  before update on public.education_progress
  for each row execute function private.set_updated_at();

alter table public.education_progress enable row level security;

create policy "education_progress: 본인 진도 전체" on public.education_progress
  for all to authenticated
  using (expert_id = (select auth.uid()))
  with check (expert_id = (select auth.uid()));

-- =====================================================================
-- contact_inquiries: 홈페이지 문의 (누구나 등록, 관리자만 조회)
-- =====================================================================
create table public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 50),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  inquiry_type text not null check (char_length(inquiry_type) <= 50),
  message text not null check (char_length(message) between 1 and 4000),
  privacy_consent boolean not null check (privacy_consent = true),
  status public.inquiry_status not null default 'new',
  created_at timestamptz not null default now()
);

alter table public.contact_inquiries enable row level security;

create policy "contact_inquiries: 누구나 등록" on public.contact_inquiries
  for insert to anon, authenticated
  with check (privacy_consent = true and status = 'new');

create policy "contact_inquiries: 관리자 조회" on public.contact_inquiries
  for select to authenticated
  using ((select private.is_admin()));

create policy "contact_inquiries: 관리자 상태 변경" on public.contact_inquiries
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- =====================================================================
-- audit_events: 변경 기록 (민감 본문 복사 금지, 추가만 가능)
-- =====================================================================
create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid default auth.uid() references public.profiles (id) on delete set null,
  action text not null check (char_length(action) <= 50),
  entity_type text not null check (char_length(entity_type) <= 50),
  entity_id uuid,
  metadata_minimal jsonb not null default '{}'::jsonb
    check (pg_column_size(metadata_minimal) <= 2048),
  created_at timestamptz not null default now()
);
comment on table public.audit_events is '중요 변경·접속 기록. 건강 기록 등 민감 본문은 넣지 않는다. 앱에서 수정·삭제 불가, 최소 2년 보관(개인정보 안전성 확보조치 기준 접속기록 보관 고려).';

create index audit_events_actor_idx on public.audit_events (actor_id, created_at desc);

alter table public.audit_events enable row level security;

create policy "audit_events: 본인 행동 기록" on public.audit_events
  for insert to authenticated
  with check (actor_id = (select auth.uid()));

create policy "audit_events: 관리자 조회" on public.audit_events
  for select to authenticated
  using ((select private.is_admin()));

-- =====================================================================
-- 테이블 권한 (RLS와 함께 동작). 방문자(anon)는 공개 교육 조회와 문의 등록만.
-- =====================================================================
revoke all on
  public.members, public.sessions, public.session_exercises, public.reflections,
  public.programs, public.program_versions, public.education_modules,
  public.education_contents, public.education_progress,
  public.contact_inquiries, public.audit_events
from anon, authenticated;

grant select, delete on public.members to authenticated;
-- 열 단위 권한: 마지막 수업 날짜·삭제 예정일은 시스템만 바꾼다.
grant insert (
  id, owner_expert_id, display_name_or_code, stage, pregnancy_week, postpartum_month,
  goals, exercise_history, member_reported_notes, coach_notes, status,
  general_consent_given, general_consent_date, general_consent_method,
  health_consent_given, health_consent_date, health_consent_method
) on public.members to authenticated;
grant update (
  display_name_or_code, stage, pregnancy_week, postpartum_month,
  goals, exercise_history, member_reported_notes, coach_notes, status,
  general_consent_given, general_consent_date, general_consent_method,
  health_consent_given, health_consent_date, health_consent_method
) on public.members to authenticated;

grant select, insert, update, delete on
  public.sessions, public.session_exercises, public.reflections,
  public.programs, public.education_modules, public.education_contents,
  public.education_progress
to authenticated;

grant select, insert on public.program_versions to authenticated;
grant select, insert, update on public.contact_inquiries to authenticated;
grant select, insert on public.audit_events to authenticated;

grant select on public.education_modules, public.education_contents to anon;
grant insert on public.contact_inquiries to anon;

-- =====================================================================
-- 보관 기간: 마지막 수업 후 1년 → 강사에게 알림 → 30일 뒤 삭제
-- - 수업이 없는 회원은 등록일 기준 1년.
-- - 1단계 private.schedule_member_deletions(): 기간이 지난 회원에 삭제 예정일(오늘+30일)을 정한다.
--   강사 앱은 deletion_scheduled_on이 있는 회원을 '삭제 예정'으로 안내한다(Sprint 2~6 화면).
-- - 2단계 private.purge_expired_members(): 삭제 예정일이 지난 회원을 지운다.
--   그 사이 새 수업이 생기면 예정이 취소되어 지워지지 않는다.
-- - 회원을 지우면 수업·운동 항목·회고가 함께 지워진다(cascade).
-- - 감사 로그에는 건수만 남긴다(회원 정보 복사 금지).
-- - 앱 사용자는 실행할 수 없다. 매일 자동 실행(pg_cron 등)은 Sprint 6에서 설정.
-- =====================================================================
create or replace function private.schedule_member_deletions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  update public.members
  set deletion_scheduled_on = current_date + 30
  where deletion_scheduled_on is null
    and coalesce(last_session_date, created_at::date) < current_date - interval '1 year';
  get diagnostics n = row_count;

  if n > 0 then
    insert into public.audit_events (actor_id, action, entity_type, metadata_minimal)
    values (null, 'retention_scheduled', 'members', jsonb_build_object('count', n));
  end if;
  return n;
end;
$$;

create or replace function private.purge_expired_members()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  delete from public.members
  where deletion_scheduled_on is not null
    and deletion_scheduled_on <= current_date
    and coalesce(last_session_date, created_at::date) < current_date - interval '1 year';
  get diagnostics n = row_count;

  if n > 0 then
    insert into public.audit_events (actor_id, action, entity_type, metadata_minimal)
    values (null, 'retention_purge', 'members', jsonb_build_object('deleted_count', n));
  end if;
  return n;
end;
$$;

revoke all on function private.schedule_member_deletions() from public, anon, authenticated;
revoke all on function private.purge_expired_members() from public, anon, authenticated;
