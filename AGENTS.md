<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## MomFlow Pro 작업 규칙

- 화면을 만들 때는 `docs/DESIGN_SYSTEM.md`의 토큰과 컴포넌트 규칙을 따른다. 색상은 `globals.css`의 토큰 클래스(`bg-ivory`, `text-sage-dark`, `bg-coral-light` 등)만 쓴다.
- 요구사항 기준은 `docs/PRD.md`.
- DB 변경은 `supabase/migrations/`에 새 파일로 추가하고, 모든 테이블에 RLS를 켠다.
- 비밀 키는 코드에 쓰지 않는다.
