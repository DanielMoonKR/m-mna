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

-- ---------------- Sprint 2: 회원 관리 ----------------
-- 6-1) (강사 B) 검색이나 상태 변경으로도 A의 회원에 닿지 않는다
do $$
declare n int;
begin
  if (select count(*) from public.members where display_name_or_code ilike '%A-%') <> 0 then
    raise exception '실패: B의 검색에 A의 회원이 나옴';
  end if;
  update public.members set status = 'inactive' where id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception '실패: B가 A의 회원을 비활성화함'; end if;
end $$;

-- 강사 A로 다시 로그인
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

-- 6-2) (강사 A) 비활성화해도 기록은 남고 다시 활성화할 수 있다 (QA-12)
do $$
begin
  update public.members set status = 'inactive' where id = '00000000-0000-4000-8000-0000000000a1';
  if (select status from public.members where id = '00000000-0000-4000-8000-0000000000a1') <> 'inactive' then
    raise exception '실패: 회원 비활성화';
  end if;
  if (select count(*) from public.members where status = 'active') <> 0 then
    raise exception '실패: 비활성 회원이 활성 목록에 나옴';
  end if;
  if (select count(*) from public.sessions where member_id = '00000000-0000-4000-8000-0000000000a1') <> 1 then
    raise exception '실패: 비활성화 후 수업 기록이 사라짐';
  end if;
  update public.members set status = 'active' where id = '00000000-0000-4000-8000-0000000000a1';
end $$;

-- 6-3) (강사 A) 회원의 주인을 바꿀 수 없다
do $$
begin
  begin
    update public.members set owner_expert_id = '00000000-0000-4000-8000-00000000000b'
    where id = '00000000-0000-4000-8000-0000000000a1';
    raise exception '실패: 회원 주인을 다른 강사로 바꿈';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 6-4) (강사 A) 본인 회원을 영구 삭제하면 수업도 함께 지워진다
do $$
begin
  insert into public.members (id, display_name_or_code, stage,
    general_consent_given, general_consent_date, general_consent_method,
    health_consent_given, health_consent_date, health_consent_method)
  values ('00000000-0000-4000-8000-0000000000a3', 'A-010', 'other', true, current_date, 'paper', true, current_date, 'electronic');
  insert into public.sessions (id, member_id, session_date)
  values ('00000000-0000-4000-8000-0000000000a4', '00000000-0000-4000-8000-0000000000a3', current_date);
  delete from public.members where id = '00000000-0000-4000-8000-0000000000a3';
  if exists (select 1 from public.sessions where id = '00000000-0000-4000-8000-0000000000a4') then
    raise exception '실패: 회원 삭제 후 수업이 남음';
  end if;
end $$;

-- 6-5) (강사 A) 감사 기록은 본인 이름으로만 남길 수 있고, 강사는 감사 기록을 볼 수 없다
do $$
begin
  insert into public.audit_events (action, entity_type, entity_id)
  values ('member_created', 'members', '00000000-0000-4000-8000-0000000000a1');
  begin
    insert into public.audit_events (actor_id, action, entity_type)
    values ('00000000-0000-4000-8000-00000000000b', 'member_created', 'members');
    raise exception '실패: 다른 강사 이름으로 감사 기록을 남김';
  exception when insufficient_privilege then null;
  end;
  if (select count(*) from public.audit_events) <> 0 then
    raise exception '실패: 강사가 감사 기록을 봄';
  end if;
end $$;

-- ---------------- Sprint 3: 수업·운동·회고 ----------------
-- 6-6) (강사 A) 수업 완료와 회고: 완료 시각 없이 완료 상태가 될 수 없고, 회고는 수업당 1개
do $$
begin
  begin
    update public.sessions set status = 'completed' where id = '00000000-0000-4000-8000-0000000000a2';
    raise exception '실패: 완료 시각 없이 완료됨';
  exception when check_violation then null;
  end;
  update public.session_exercises set actual_status = 'done' where session_id = '00000000-0000-4000-8000-0000000000a2';
  update public.sessions set status = 'completed', completed_at = now(), actual_notes = '테스트'
  where id = '00000000-0000-4000-8000-0000000000a2';
  insert into public.reflections (session_id, check_next_time)
  values ('00000000-0000-4000-8000-0000000000a2', '다음 확인');
  begin
    insert into public.reflections (session_id, check_next_time)
    values ('00000000-0000-4000-8000-0000000000a2', '두 번째');
    raise exception '실패: 한 수업에 회고가 두 개 저장됨';
  exception when unique_violation then null;
  end;
end $$;

-- 강사 B로 로그인
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

-- 6-7) (강사 B) A의 회고·운동을 보거나, A의 수업에 운동·회고를 붙일 수 없다
do $$
declare n int;
begin
  if (select count(*) from public.reflections) <> 0 then raise exception '실패: B가 A의 회고를 봄'; end if;
  begin
    insert into public.session_exercises (session_id, exercise_name)
    values ('00000000-0000-4000-8000-0000000000a2', '침범');
    raise exception '실패: B가 A의 수업에 운동을 추가함';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.reflections (session_id, check_next_time)
    values ('00000000-0000-4000-8000-0000000000a2', '침범');
    raise exception '실패: B가 A의 수업에 회고를 씀';
  exception when foreign_key_violation or unique_violation then null;
  end;
  update public.reflections set check_next_time = '침범' where session_id = '00000000-0000-4000-8000-0000000000a2';
  get diagnostics n = row_count;
  if n <> 0 then raise exception '실패: B가 A의 회고를 수정함'; end if;
  update public.session_exercises set exercise_name = '침범' where session_id = '00000000-0000-4000-8000-0000000000a2';
  get diagnostics n = row_count;
  if n <> 0 then raise exception '실패: B가 A의 운동을 수정함'; end if;
  delete from public.sessions where id = '00000000-0000-4000-8000-0000000000a2';
  get diagnostics n = row_count;
  if n <> 0 then raise exception '실패: B가 A의 수업을 삭제함'; end if;
end $$;

-- 강사 A로 다시 로그인
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

-- ---------------- Sprint 4: 교육 ----------------
-- 6-8) (강사 A) 게시된 교육만 보이고 교육은 고칠 수 없다. 진도·메모는 본인 것만, 연결은 본인 회원·수업만
reset role;
insert into public.education_modules (id, title, publish_status) values
  ('00000000-0000-4000-8000-0000000000e1', '테스트 게시 모듈', 'published'),
  ('00000000-0000-4000-8000-0000000000e2', '테스트 초안 모듈', 'draft');
insert into public.education_contents (id, module_id, title, content_type, publish_status) values
  ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e1', '게시 콘텐츠', 'task', 'published'),
  ('00000000-0000-4000-8000-0000000000e4', '00000000-0000-4000-8000-0000000000e2', '초안 콘텐츠', 'article', 'published');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
declare n int;
begin
  if exists (select 1 from public.education_modules where id = '00000000-0000-4000-8000-0000000000e2') then
    raise exception '실패: 강사가 초안 모듈을 봄';
  end if;
  if exists (select 1 from public.education_contents where id = '00000000-0000-4000-8000-0000000000e4') then
    raise exception '실패: 강사가 초안 모듈의 콘텐츠를 봄';
  end if;
  update public.education_modules set title = '침범' where id = '00000000-0000-4000-8000-0000000000e1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception '실패: 강사가 교육 모듈을 수정함'; end if;
  insert into public.education_progress (content_id, status, notes, linked_member_id, linked_session_id)
  values ('00000000-0000-4000-8000-0000000000e3', 'in_progress', '메모',
          '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a2');
  begin
    update public.education_progress set status = 'completed' where content_id = '00000000-0000-4000-8000-0000000000e3';
    raise exception '실패: 완료 시각 없이 교육 완료';
  exception when check_violation then null;
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.education_progress) <> 0 then raise exception '실패: B가 A의 교육 진도를 봄'; end if;
  begin
    insert into public.education_progress (content_id, linked_member_id)
    values ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000a1');
    raise exception '실패: B가 A의 회원을 과제에 연결함';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.education_progress (content_id, linked_session_id)
    values ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000a2');
    raise exception '실패: B가 A의 수업을 과제에 연결함';
  exception when foreign_key_violation then null;
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

-- 6-9) (Sprint 5) 프로그램은 본인 것만, 버전은 추가만. 관리자 함수·교육 관리는 관리자만
insert into public.programs (id, title) values ('00000000-0000-4000-8000-0000000000f1', 'A 프로그램');
insert into public.program_versions (program_id, version_no, content_json, change_note)
values ('00000000-0000-4000-8000-0000000000f1', 1, '{"exercises":[{"exercise_name":"호흡"}]}', '처음 저장');
do $$
declare n int;
begin
  begin
    update public.program_versions set change_note = '고침' where program_id = '00000000-0000-4000-8000-0000000000f1';
    raise exception '실패: 프로그램 버전이 수정됨';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.program_versions (program_id, version_no) values ('00000000-0000-4000-8000-0000000000f1', 1);
    raise exception '실패: 같은 버전 번호가 두 번 저장됨';
  exception when unique_violation then null;
  end;
  begin
    insert into public.program_versions (program_id, version_no, content_json)
    values ('00000000-0000-4000-8000-0000000000f1', 2, jsonb_build_object('x', repeat('가', 40000)));
    raise exception '실패: 너무 큰 버전 내용이 저장됨';
  exception when check_violation then null;
  end;
  begin
    perform public.admin_list_experts();
    raise exception '실패: 강사가 관리자 계정 목록을 봄';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_set_account_status('00000000-0000-4000-8000-00000000000b', 'inactive');
    raise exception '실패: 강사가 다른 강사 상태를 바꿈';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.education_modules (title) values ('강사가 만든 모듈');
    raise exception '실패: 강사가 교육 모듈을 만듦';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set status = 'inactive' where id = '00000000-0000-4000-8000-00000000000a';
    raise exception '실패: 강사가 자기 계정 상태를 바꿈';
  exception when insufficient_privilege then null;
  end;
  if exists (select 1 from public.contact_inquiries) then raise exception '실패: 강사가 문의를 봄'; end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
do $$
declare n int;
begin
  if exists (select 1 from public.programs where id = '00000000-0000-4000-8000-0000000000f1') then raise exception '실패: B가 A의 프로그램을 봄'; end if;
  if exists (select 1 from public.program_versions where program_id = '00000000-0000-4000-8000-0000000000f1') then raise exception '실패: B가 A의 프로그램 버전을 봄'; end if;
  begin
    insert into public.program_versions (program_id, version_no) values ('00000000-0000-4000-8000-0000000000f1', 9);
    raise exception '실패: B가 A의 프로그램에 버전을 추가함';
  exception when insufficient_privilege then null;
  end;
  delete from public.programs where id = '00000000-0000-4000-8000-0000000000f1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception '실패: B가 A의 프로그램을 지움'; end if;
end $$;
-- 강사 B를 관리자로 지정(테스트 안에서만, DB에서만 가능)
reset role;
update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-00000000000b';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.admin_list_experts() where id = '00000000-0000-4000-8000-00000000000a' and member_count >= 1) <> 1 then
    raise exception '실패: 관리자가 계정 목록을 못 봄';
  end if;
  if exists (select 1 from public.programs) then raise exception '실패: 관리자가 강사 프로그램을 봄'; end if;
  if exists (select 1 from public.members) then raise exception '실패: 관리자가 회원 건강 기록을 봄'; end if;
  perform public.admin_set_account_status('00000000-0000-4000-8000-00000000000a', 'inactive');
  if (select status from public.profiles where id = '00000000-0000-4000-8000-00000000000a') <> 'inactive' then
    raise exception '실패: 관리자가 계정 상태를 못 바꿈';
  end if;
  if not exists (select 1 from public.audit_events where action = 'expert_status_changed' and entity_id = '00000000-0000-4000-8000-00000000000a') then
    raise exception '실패: 계정 상태 변경이 기록되지 않음';
  end if;
  begin
    perform public.admin_set_account_status('00000000-0000-4000-8000-00000000000b', 'inactive');
    raise exception '실패: 관리자가 자기 상태를 바꿈';
  exception when insufficient_privilege then null;
  end;
  insert into public.education_modules (id, title) values ('00000000-0000-4000-8000-0000000000e5', '관리자 초안');
  update public.education_modules set publish_status = 'published' where id = '00000000-0000-4000-8000-0000000000e5';
  if not exists (select 1 from public.education_modules where id = '00000000-0000-4000-8000-0000000000e2') then
    raise exception '실패: 관리자가 초안 모듈을 못 봄';
  end if;
end $$;
-- 비활성이 된 강사 A는 새 프로그램을 만들 수 없다
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
begin
  begin
    insert into public.programs (title) values ('비활성 강사 프로그램');
    raise exception '실패: 비활성 강사가 프로그램을 만듦';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
update public.profiles set status = 'active', role = 'expert' where id in ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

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
