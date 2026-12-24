# EUI Campus Hub

**EUI Campus Hub** is a university events and workshops platform built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase (Auth + Row Level Security).

## Features

- **Authentication & Student Profiles (`/login`, `/signup`)**: Email/password sign in and sign up powered by Supabase Auth and `@supabase/ssr`, with required major selection (`engineering`, `cs`, `bis`, `digital_arts`) persisted to `public.profiles`.
- **Major-Based Event Filtering**: Students see events targeting `All Majors` or their own major, enforced by both authenticated Supabase queries and RLS policies.
- **Event Registration (`/events/[id]`)**: Live seat availability, duplicate/full/ended protection, and pre-filled registration for signed-in students.
- **Admin Dashboard (`/admin`, `/admin/new`)**: Restricted to users with `profiles.role === 'admin'`. Admins can view all events, create events targeted to specific majors or all majors, and delete events with confirmation.
- **Modern Dark UI**: Responsive dark-mode design with glassmorphic navigation, color-coded major badges, and category filtering.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Create a production build
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests
- `npx tsc --noEmit` — Run TypeScript typechecking
