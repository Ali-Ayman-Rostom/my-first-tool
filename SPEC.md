# CampusHub — Technical Specification (v1)

## 1. Overview
CampusHub is a university web portal where administrators post extracurricular workshops and student activities, and students browse and register in one click.

## 2. Tech Stack
- Framework: Next.js (App Router) + TypeScript
- Styling: Tailwind CSS
- Database: Supabase (PostgreSQL)
- Testing: Vitest
- Deployment: Vercel

## 3. Data Model (Supabase / PostgreSQL)
### Table: events
- id: uuid, PK, default gen_random_uuid()
- title: text, NOT NULL
- description: text, NOT NULL
- category: text, NOT NULL, CHECK (category in ('Workshop', 'Seminar', 'Club Activity', 'Competition'))
- organizer: text, NOT NULL
- date_time: timestamptz, NOT NULL
- location: text, NOT NULL
- capacity: integer, NOT NULL, CHECK (capacity > 0)
- created_at: timestamptz, NOT NULL, default now()

### Table: registrations (Slice 2)
- id: uuid, PK, default gen_random_uuid()
- event_id: uuid, NOT NULL, FK -> events(id) ON DELETE CASCADE
- student_name: text, NOT NULL
- student_email: text, NOT NULL
- created_at: timestamptz, NOT NULL, default now()
- Unique Constraint: UNIQUE (event_id, student_email)

## 4. Core User Flows & Routes
### Slice 1 (Homework 2)
- / (Event Feed): Displays all events from Supabase ordered by date_time ASC, with category filter pills (All, Workshop, Seminar, Club Activity, Competition).
- /admin/new (Create Event): Form for an admin to create an event (title, description, category dropdown, organizer, date_time, location, capacity).
- Server Action or POST /api/events: Validates input, inserts row into Supabase events table, revalidates /, and redirects to /.

### Slice 2 (Session 3)
- /events/[id]: Event detail view + registration form (Name + University Email).
- Seat count logic: remaining_seats = capacity - count(registrations). Disable registration when remaining_seats <= 0.
- Auth & RLS: Add Supabase Auth and Row Level Security in Session 3.

## 5. Validation & Edge Cases
- Reject empty required fields, invalid categories, or capacity <= 0 with clear error messages.
- Block duplicate registration for the same (event_id, student_email) pair.
- Return graceful empty state on / when no events exist yet.
