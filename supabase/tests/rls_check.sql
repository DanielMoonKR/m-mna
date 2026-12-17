-- =====================================================================
-- 권한(RLS) 점검 스크립트
-- 가짜 강사 2명을 만들어 서로의 데이터가 막히는지 확인하고, 마지막에 모두 되돌린다(rollback).
-- 실제 데이터는 남지 않는다. 실패하면 오류 메시지로 어떤 항목이 실패했는지 알려준다.
-- 실행: Supabase 대시보드 SQL Editor에 붙여넣고 Run
-- =====================================================================
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'rls-test-a@example.com', '{"display_name":"강사A"}'),
  ('00000000-0000-4000-8000-00000000000b', 'rls-test-b@example.com', '{"display_name":"강사B"}');

-- 1) 가입하면 프로필이 강사(expert)로 자동 생성된다
do $$
begin
  if (select count(*) from public.profiles
      where id in ('00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-00000000000b')
        and role = 'expert') <> 2 then
    raise exception '실패: 가입 시 프로필 자동 생성';
  end if;
end $$;

-- ---------------- 강사 A로 로그인한 상태 ----------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

insert into public.members (id, display_name_or_code, stage, pregnancy_week,
  general_consent_given, general_consent_date, general_consent_method,
  health_consent_given, health_consent_date, health_consent_method)
values ('00000000-0000-4000-8000-0000000000a1', 'A-001', 'prenatal', 24, true, current_date, 'paper', true, current_date, 'paper');

insert into public.sessions (id, member_id, session_date)
values ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a1', current_date);

insert into public.session_exercises (session_id, exercise_name)
values ('00000000-0000-4000-8000-0000000000a2', '호흡 연습');

-- 2) 동의 없이 회원 등록은 막힌다 (일반 동의, 건강정보 동의 각각)
do $$
begin
  begin
    insert into public.members (display_name_or_code, stage,
      general_consent_given, general_consent_date, general_consent_method,
  health_consent_given, health_consent_date, health_consent_method)
    values ('A-002', 'postpartum', false, current_date, 'paper', true, current_date, 'paper');
    raise exception '실패: 일반 동의 없이 회원이 저장됨';
  exception when check_violation then null;
  end;
  begin
    insert into public.members (display_name_or_code, stage,
      general_consent_given, general_consent_date, general_consent_method,
  health_consent_given, health_consent_date, health_consent_method)
    values ('A-003', 'postpartum', true, current_date, 'paper', false, current_date, 'paper');
    raise exception '실패: 건강정보 동의 없이 회원이 저장됨';
  exception when check_violation then null;
  end;
  begin
    insert into public.members (display_name_or_code, stage,
      general_consent_given, general_consent_date, general_consent_method, health_consent_given, health_consent_method)
    values ('A-004', 'postpartum', true, current_date, 'paper', true, 'paper');
    raise exception '실패: 건강정보 동의 날짜 없이 회원이 저장됨';
  exception when not_null_violation then null;
  end;
  begin
    insert into public.members (display_name_or_code, stage, postpartum_month,
      general_consent_given, general_consent_date, general_consent_method,
  health_consent_given, health_consent_date, health_consent_method)
    values ('A-005', 'postpartum', 61, true, current_date, 'paper', true, current_date, 'paper');
    raise exception '실패: 산후 61개월이 저장됨';
  exception when check_violation then null;
  end;
end $$;

-- 2-1) 수업을 만들면 회원의 마지막 수업 날짜가 갱신된다
do $$
begin
  if (select last_session_date from public.members
      where id = '00000000-0000-4000-8000-0000000000a1') is distinct from current_date then
    raise exception '실패: 마지막 수업 날짜가 갱신되지 않음';
  end if;
end $$;

-- 2-2) 앱 사용자는 보관 기간 함수를 실행하거나 삭제 예정일을 바꿀 수 없다
do $$
begin
  begin
    perform private.purge_expired_members();
    raise exception '실패: 앱 사용자가 삭제 함수를 실행함';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.members set deletion_scheduled_on = null;
    raise exception '실패: 앱 사용자가 삭제 예정일을 바꿈';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 3) 본인이 관리자 권한으로 바꿀 수 없다
do $$
begin
  begin
    update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-00000000000a';
    raise exception '실패: 사용자가 스스로 관리자가 됨';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---------------- 강사 B로 로그인한 상태 ----------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

-- 4) 다른 강사의 회원·수업·운동 항목·프로필이 보이지 않는다
do $$
begin
  if (select count(*) from public.members) <> 0 then raise exception '실패: B가 A의 회원을 봄'; end if;
  if (select count(*) from public.sessions) <> 0 then raise exception '실패: B가 A의 수업을 봄'; end if;
  if (select count(*) from public.session_exercises) <> 0 then raise exception '실패: B가 A의 운동 항목을 봄'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception '실패: B가 다른 프로필을 봄'; end if;
end $$;

-- 5) 다른 강사의 회원을 고치거나 지울 수 없다
do $$
declare n int;
begin
  update public.members set coach_notes = '침범' where id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception '실패: B가 A의 회원을 수정함'; end if;
  delete from public.members where id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception '실패: B가 A의 회원을 삭제함'; end if;
end $$;

-- 6) 다른 강사의 회원으로 수업을 만들거나, 다른 강사 이름으로 회원을 만들 수 없다
do $$
begin
  begin
    insert into public.sessions (member_id, session_date)
    values ('00000000-0000-4000-8000-0000000000a1', current_date);
    raise exception '실패: B가 A의 회원으로 수업을 만듦';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.members (owner_expert_id, display_name_or_code, stage,
      general_consent_given, general_consent_date, general_consent_method,
  health_consent_given, health_consent_date, health_consent_method)
    values ('00000000-0000-4000-8000-00000000000a', 'B-x', 'other', true, current_date, 'paper', true, current_date, 'paper');
    raise exception '실패: B가 A 명의로 회원을 만듦';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---------------- 로그인하지 않은 방문자 ----------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- 7) 방문자는 회원 데이터에 접근할 수 없고, 문의는 동의해야 남길 수 있다
do $$
begin
  begin
    perform 1 from public.members;
    raise exception '실패: 방문자가 회원 테이블에 접근함';
  exception when insufficient_privilege then null;
  end;
  insert into public.contact_inquiries (name, email, inquiry_type, message, privacy_consent)
  values ('테스트', 'test@example.com', 'general', '문의 테스트', true);
  begin
    insert into public.contact_inquiries (name, email, inquiry_type, message, privacy_consent)
    values ('테스트', 'test@example.com', 'general', '문의 테스트', false);
    raise exception '실패: 동의 없이 문의가 저장됨';
  exception when check_violation or insufficient_privilege then null;
  end;
end $$;

reset role;

-- 8) 보관 기간: 1년 지난 회원은 삭제 예정(30일 뒤)이 되고, 예정일이 지나야 삭제된다
update public.sessions set session_date = current_date - 400
where id = '00000000-0000-4000-8000-0000000000a2';
do $$
begin
  if private.schedule_member_deletions() < 1 then
    raise exception '실패: 1년 지난 회원에 삭제 예정일이 정해지지 않음';
  end if;
  if (select deletion_scheduled_on from public.members
      where id = '00000000-0000-4000-8000-0000000000a1') <> current_date + 30 then
    raise exception '실패: 삭제 예정일이 30일 뒤가 아님';
  end if;
  perform private.purge_expired_members();
  if not exists (select 1 from public.members where id = '00000000-0000-4000-8000-0000000000a1') then
    raise exception '실패: 30일이 지나기 전에 삭제됨';
  end if;
  -- 30일이 지났다고 가정
  update public.members set deletion_scheduled_on = current_date
  where id = '00000000-0000-4000-8000-0000000000a1';
  perform private.purge_expired_members();
  if exists (select 1 from public.members where id = '00000000-0000-4000-8000-0000000000a1') then
    raise exception '실패: 예정일이 지난 회원이 삭제되지 않음';
  end if;
  if exists (select 1 from public.sessions where id = '00000000-0000-4000-8000-0000000000a2') then
    raise exception '실패: 회원 삭제 시 수업이 함께 삭제되지 않음';
  end if;
end $$;

-- 9) 강사가 탈퇴하면 그 강사의 회원 기록이 전부 삭제된다
insert into public.members (owner_expert_id, display_name_or_code, stage,
  general_consent_given, general_consent_date, general_consent_method,
  health_consent_given, health_consent_date, health_consent_method)
values ('00000000-0000-4000-8000-00000000000b', 'B-001', 'other', true, current_date, 'paper', true, current_date, 'paper');
delete from auth.users where id = '00000000-0000-4000-8000-00000000000b';
do $$
begin
  if exists (select 1 from public.members where owner_expert_id = '00000000-0000-4000-8000-00000000000b') then
    raise exception '실패: 강사 탈퇴 후 회원 기록이 남음';
  end if;
end $$;

select '모든 권한 점검 통과' as result;

rollback;
