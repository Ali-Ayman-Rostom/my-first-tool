---
name: pr-review
description: >-
  Reviews a feature branch or pull request by inspecting the git diff against main
  for unhandled errors, missing empty/loading states, console.log statements,
  hardcoded secrets, and broken links, then outputs a concise report grouped into
  Must Fix, Suggestions, and Verified. Use this skill when the user asks for a PR
  review, pre-merge check, or diff audit against main.
---

# PR Review

Run a focused, structured review of the current branch and working tree against `main`.

## Steps

1. **Inspect the git diff against `main`**
   - Check the working tree and branch status with `git status -sb`.
   - Inspect all committed changes against `main` using `git diff main...HEAD --stat` and `git diff main...HEAD`.
   - If there are staged or unstaged local changes, inspect them as well (`git diff --cached`, `git diff`, and any untracked source files) so nothing about to be committed is missed.

2. **Audit changed files across five areas**
   - **Unhandled errors**: Look for unchecked async calls, database/API queries, Server Actions, or `fetch` calls that lack `try/catch`, error-result checks, or user-facing error handling.
   - **Missing empty & loading states**: Verify pages, lists, and forms handle empty data gracefully, provide loading/pending indicators (`<Suspense>` fallbacks, disabled submit buttons), and handle missing/404 records cleanly.
   - **Stray `console.log` statements**: Flag leftover `console.log`, `console.debug`, or temporary debug output added in production code (ignore intentional test fixtures or CLI entrypoints where output is expected).
   - **Hardcoded secrets**: Scan added lines and staged/untracked files for API keys, tokens, passwords, Supabase service role keys, connection strings, or committed `.env` / `.env.local` files.
   - **Broken links**: Verify internal `Link` / `href` targets, redirects (`redirect(...)`), `revalidatePath(...)` paths, and markdown/file links point to real routes or files in the repository.

3. **Verify findings before reporting**
   - Read surrounding file context for any suspected issue to avoid false positives.
   - Cite exact file paths and line numbers for every finding.

## Output Format

Present a concise review grouped into these exact three sections:

### Must Fix
- Blocking defects (security/secret leaks, unhandled runtime errors, broken links/routes, missing required states). Include `file:line`, what is wrong, and the minimal fix. Write `None.` if no blocking issues were found.

### Suggestions
- Non-blocking polish, edge-case hardening, or readability improvements. Write `None.` if there are none.

### Verified
- Bullet list confirming each audited category (error handling, empty/loading states, `console.log` check, secrets check, links check) that passed cleanly.
