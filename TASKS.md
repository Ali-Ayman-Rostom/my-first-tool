np# CampusHub — Tasks

## Phase 1: Scaffold & Database Setup
- [x] Initialize Next.js (App Router, TypeScript, Tailwind CSS) project.
- [x] Create Supabase project and configure .env.local (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY).
- [x] Add .env.example and confirm .env.local is in .gitignore.
- [x] Run SQL migration in Supabase to create the events table.
- [x] Set up Supabase client helper in src/lib/supabase.ts.
- [x] Set up Vitest test runner and verify a sample test passes.

## Phase 2: Slice 1 — Create & List Events (HW2 Core Loop)
- [x] Create event validation helper (src/lib/validation.ts).
- [x] Implement createEvent to validate and insert into events.
- [x] Implement getEvents query to fetch events ordered by date_time ASC.
- [x] Build /admin/new page with the event creation form.
- [x] Build / page to display the event feed with category filter.
- [x] Write automated tests for validation, creating an event, and fetching events.
- [x] Verify npm test and npm run build pass.

## Phase 3: Ship It (GitHub Workflow)
- [ ] Create feature branch feat/slice-1-events.
- [ ] Commit changes in logical commits.
- [ ] Push branch and open Pull Request to main.
- [ ] Inspect diff and merge PR.
