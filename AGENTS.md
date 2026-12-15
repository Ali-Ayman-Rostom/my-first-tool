# AGENTS.md — CampusHub Rules & Boundaries

## Commands
- Install: npm install
- Dev server: npm run dev
- Run tests: npm test
- Lint: npm run lint
- Typecheck: npx tsc --noEmit
- Production build: npm run build

## Architecture & Boundaries
- Stack: Next.js App Router, TypeScript, Tailwind CSS, Supabase (@supabase/supabase-js).
- Keep all Supabase queries in src/lib/ or Server Actions/Route Handlers—do not put raw DB calls in client components.
- Follow SPEC.md and TASKS.md. Work on one task/slice at a time.

## Definition of Done
- TypeScript compiles with zero errors (npx tsc --noEmit).
- Linter passes (npm run lint).
- All tests pass (npm test).

## Never List
- NEVER commit .env, .env.local, API keys, or Supabase service role keys.
- NEVER push directly to main—always use a feature branch and Pull Request.
- NEVER skip or delete failing tests.
- NEVER install extra dependencies without confirming they are needed.
- NEVER build out-of-scope features (payments, QR codes, notifications, or auth before Session 3).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
