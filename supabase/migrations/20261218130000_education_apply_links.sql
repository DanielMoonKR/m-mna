-- =====================================================================
-- Sprint 4: 적용 과제를 회원·수업에 연결 (PRD EDU-03, PRD 검토 D4)
-- 과제 메모에서 본인 회원 또는 본인 수업을 골라 링크만 건다.
-- - (회원, 강사) / (수업, 강사) 짝 외래키로 남의 회원·수업은 연결할 수 없다.
-- - 회원·수업이 지워지면 연결만 풀린다(진도와 메모는 남음).
-- =====================================================================
alter table public.education_progress
  add column linked_member_id uuid,
  add column linked_session_id uuid,
  add constraint education_progress_linked_member_fk
    foreign key (linked_member_id, expert_id)
    references public.members (id, owner_expert_id)
    on delete set null (linked_member_id),
  add constraint education_progress_linked_session_fk
    foreign key (linked_session_id, expert_id)
    references public.sessions (id, expert_id)
    on delete set null (linked_session_id);

comment on column public.education_progress.linked_member_id is '적용 과제를 연결한 본인 회원 (선택)';
comment on column public.education_progress.linked_session_id is '적용 과제를 연결한 본인 수업 (선택)';

create index education_progress_linked_member_idx on public.education_progress (linked_member_id);
create index education_progress_linked_session_idx on public.education_progress (linked_session_id);

-- 완료 상태와 완료 시각을 맞춘다
alter table public.education_progress
  add constraint education_progress_completed_at_check
  check ((status = 'completed') = (completed_at is not null));
