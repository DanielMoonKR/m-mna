-- Sprint 6: 베타 안정화
-- 1) 보관 기간 자동 실행(pg_cron): 매일 새벽(한국 시간) 회원 삭제 예정 지정 → 예정일 지난 회원 삭제
-- 2) 문의 보관: 답변 완료 시각을 남기고, 답변 완료 후 1년 지난 문의를 매일 삭제
-- 3) 외래키 인덱스 보강(Supabase 성능 점검 권고)

-- ---------------------------------------------------------------------
-- 2) 문의 답변 완료 시각
-- ---------------------------------------------------------------------
alter table public.contact_inquiries add column closed_at timestamptz;

-- 상태가 '답변 완료'가 되면 시각을 남기고, 다시 열면 지운다 (앱에서 직접 바꿀 수 없음)
create or replace function private.set_inquiry_closed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'closed' and (tg_op = 'INSERT' or old.status is distinct from 'closed') then
    new.closed_at := now();
  elsif new.status <> 'closed' then
    new.closed_at := null;
  else
    new.closed_at := old.closed_at;
  end if;
  return new;
end;
$$;

create trigger contact_inquiries_set_closed_at
  before insert or update on public.contact_inquiries
  for each row execute function private.set_inquiry_closed_at();

revoke all on function private.set_inquiry_closed_at() from public, anon, authenticated;

create or replace function private.purge_closed_inquiries()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  delete from public.contact_inquiries
  where status = 'closed'
    and closed_at is not null
    and closed_at < now() - interval '1 year';
  get diagnostics n = row_count;
  if n > 0 then
    insert into public.audit_events (actor_id, action, entity_type, metadata_minimal)
    values (null, 'retention_purge', 'contact_inquiries', jsonb_build_object('deleted_count', n));
  end if;
  return n;
end;
$$;

revoke all on function private.purge_closed_inquiries() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 1) 매일 자동 실행 (UTC 기준. 18:10 UTC = 한국 03:10)
-- ---------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;

select cron.schedule('retention-schedule-members', '10 18 * * *', $$select private.schedule_member_deletions()$$);
select cron.schedule('retention-purge-members', '20 18 * * *', $$select private.purge_expired_members()$$);
select cron.schedule('retention-purge-inquiries', '30 18 * * *', $$select private.purge_closed_inquiries()$$);

-- ---------------------------------------------------------------------
-- 3) 외래키 인덱스
-- ---------------------------------------------------------------------
create index if not exists sessions_member_expert_idx on public.sessions (member_id, expert_id);
create index if not exists reflections_session_expert_idx on public.reflections (session_id, expert_id);
-- 연결 외래키는 (연결 ID, 강사) 짝이므로 짝 인덱스로 바꾼다
drop index if exists public.education_progress_linked_member_idx;
drop index if exists public.education_progress_linked_session_idx;
create index education_progress_link_member_fk_idx on public.education_progress (linked_member_id, expert_id);
create index education_progress_link_session_fk_idx on public.education_progress (linked_session_id, expert_id);
