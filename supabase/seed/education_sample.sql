-- =====================================================================
-- 교육 예시 모듈 (사용자 결정 2026-12-18: 경은 콘텐츠 전까지 예시 게시)
-- 경은 확정 콘텐츠가 오면 이 모듈의 콘텐츠를 교체하고 제목의 "(예시)"를 뗀다.
-- 실제 회원 진단·처방 예시가 아니다. 의료 판단은 의료진과 협의하도록 안내한다.
-- 여러 번 실행해도 같은 ID로 덮어쓴다.
-- =====================================================================
insert into public.education_modules (id, title, summary, objectives, audience, sort_order, publish_status)
values (
  '10000000-0000-4000-8000-000000000001',
  '산후 회복기 회원 상태 확인하는 법 (예시)',
  '산후 회원과 처음 만날 때 무엇을 묻고 어떻게 관찰할지 정리하고, 그 내용을 첫 수업 설계에 연결하는 과정이에요. 지금 보이는 내용은 화면 확인용 예시이며 정식 콘텐츠로 바뀔 예정이에요.',
  E'첫 만남에서 확인할 질문을 스스로 정리한다\n회원이 표현한 말과 강사가 관찰한 점을 구분해 기록한다\n확인한 내용을 오늘 목표와 전략으로 연결한다',
  '산후 회원을 지도하거나 지도할 예정인 운동 강사',
  0,
  'published'
)
on conflict (id) do update set
  title = excluded.title, summary = excluded.summary, objectives = excluded.objectives,
  audience = excluded.audience, sort_order = excluded.sort_order, publish_status = excluded.publish_status;

insert into public.education_contents (id, module_id, title, content_type, body_or_url, key_questions, practice_task, sort_order, publish_status)
values
(
  '10000000-0000-4000-8000-000000000011',
  '10000000-0000-4000-8000-000000000001',
  '첫 만남에서 확인할 것',
  'article',
  E'(예시 본문)\n\n산후 회원과의 첫 수업은 운동보다 대화가 먼저예요. 회원이 지금 어떤 하루를 보내고 있는지, 수업에서 무엇을 기대하는지 듣는 데서 시작해요.\n\n회원이 직접 말한 내용(예: "허리가 뻐근해요")과 강사가 본 것(예: 일어날 때 한쪽으로 기대는 모습)을 나눠서 기록하면, 다음 수업에서 변화를 비교하기 쉬워요.\n\n이 서비스는 의료 판단을 하지 않아요. 통증이나 걱정되는 증상이 있으면 담당 의료진과 먼저 상의하도록 안내해 주세요.',
  E'오늘 회원에게 가장 먼저 묻고 싶은 것은 무엇인가요?\n회원의 말과 내가 관찰한 것을 어떻게 구분해 적을까요?',
  null,
  0,
  'published'
),
(
  '10000000-0000-4000-8000-000000000012',
  '10000000-0000-4000-8000-000000000001',
  '영상: 상태 확인 대화 예시',
  'video',
  null,
  E'영상 속 강사는 어떤 순서로 질문했나요?\n내 수업이라면 어떤 질문을 더할까요?',
  null,
  1,
  'published'
),
(
  '10000000-0000-4000-8000-000000000013',
  '10000000-0000-4000-8000-000000000001',
  '적용 과제: 다음 수업에서 질문 3개 써 보기',
  'task',
  E'(예시 과제)\n\n다음 산후 회원 수업 전에 상태를 확인할 질문 3개를 정리해 보세요. 수업 설계 화면의 "오늘 확인할 점"에 적고, 수업 뒤 회고에서 회원 반응을 남겨 보세요.',
  null,
  E'1. 질문 3개를 메모에 적어요.\n2. 적용한 회원이나 수업을 아래에서 연결해요.\n3. 수업 뒤 회고에서 어떤 질문이 도움이 됐는지 남겨요.',
  2,
  'published'
)
on conflict (id) do update set
  title = excluded.title, content_type = excluded.content_type, body_or_url = excluded.body_or_url,
  key_questions = excluded.key_questions, practice_task = excluded.practice_task,
  sort_order = excluded.sort_order, publish_status = excluded.publish_status;
