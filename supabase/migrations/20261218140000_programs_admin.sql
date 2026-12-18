-- Sprint 5: 프로그램·관리자
-- 1) 프로그램 버전 내용 크기 제한
-- 2) 관리자: 전문가 목록(이메일·최근 로그인·회원 수만, 건강 기록 없음) 조회 함수
-- 3) 관리자: 전문가 계정 활성/비활성 변경 함수
--    profiles.status 열에 update 권한을 주면 본인 수정 정책 때문에 강사가 자기 상태를
--    바꿀 수 있게 되므로, 열 권한 대신 관리자 확인을 거치는 함수로만 바꾼다.

-- ---------------------------------------------------------------------
-- 1) program_versions.content_json 크기 제한 (운동 20개 기준 넉넉히 64KB)
-- ---------------------------------------------------------------------
alter table public.program_versions
  add constraint program_versions_content_size
  check (pg_column_size(content_json) <= 65536);

-- ---------------------------------------------------------------------
-- 2) 관리자용 전문가 목록
-- ---------------------------------------------------------------------
create or replace function public.admin_list_experts()
returns table (
  id uuid,
  display_name text,
  email text,
  role public.user_role,
  status public.account_status,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  member_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select p.id, p.display_name, u.email::text, p.role, p.status, p.created_at,
           u.last_sign_in_at,
           (select count(*) from public.members m where m.owner_expert_id = p.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_experts() from public, anon;
grant execute on function public.admin_list_experts() to authenticated;

-- ---------------------------------------------------------------------
-- 3) 관리자용 계정 상태 변경 (본인·다른 관리자는 바꿀 수 없음)
-- ---------------------------------------------------------------------
create or replace function public.admin_set_account_status(
  target_id uuid,
  new_status public.account_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role public.user_role;
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if target_id = (select auth.uid()) then
    raise exception 'cannot change own status' using errcode = '42501';
  end if;
  select role into target_role from public.profiles where id = target_id;
  if target_role is null then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if target_role = 'admin' then
    raise exception 'cannot change admin status' using errcode = '42501';
  end if;

  update public.profiles set status = new_status where id = target_id;

  insert into public.audit_events (actor_id, action, entity_type, entity_id, metadata_minimal)
  values ((select auth.uid()), 'expert_status_changed', 'profiles', target_id,
          jsonb_build_object('status', new_status));
end;
$$;

revoke all on function public.admin_set_account_status(uuid, public.account_status) from public, anon;
grant execute on function public.admin_set_account_status(uuid, public.account_status) to authenticated;
