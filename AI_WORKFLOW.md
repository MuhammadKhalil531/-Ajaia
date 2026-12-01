# AI Workflow

## AI tools used

- **Claude (chat):** breaking down the brief, scoping, planning, and reviewing AI-generated output
- **Claude Code / Cursor:** code generation inside the repo

## Where AI materially sped up my work

- Scaffolded the entire backend in one phase (Prisma schema, seed, mock auth, all API routes, access logic, tests) — roughly an hour of typing compressed to review time
- Generated the TipTap editor integration, toolbar, and autosave debounce correctly on the first pass
- Produced the file import pipeline (`.txt` escaping, `marked`, `mammoth`) with correct edge-case handling
- Ran as a strict pre-submission code reviewer, finding unhandled Prisma rejections and the empty-title-from-dotfile bug before I would have caught them in testing

## What AI output I changed or rejected

- **403 vs 404 on owner-only actions:** AI returned 404 to shared editors on owner-only routes. That hides nothing (they already see the doc) and gives a confusing UX. Changed to 403 with a clear error message; 404 is kept only for users with no access at all.
- **Tailwind config overwrite:** AI replaced `next.config.ts` wholesale when removing `cacheComponents`, silently dropping the Tailwind Turbopack loader wiring. Build passed but the UI lost all styles. Caught in manual testing; restored the original config from git history. Applied the rule: edit the one failing line, don't overwrite the whole file.
- **Access control architecture:** AI rendered home and editor pages as server components reading Prisma directly instead of going through the API routes. Reviewed and kept this (fewer round trips, same access checks), but the decision was mine, not the AI's default.
- **P2025-only 404 mapping:** AI's pre-submission review wrapped Prisma calls in try/catch correctly, but mapped every Prisma error to 404. A transient Neon cold-start error would have shown "you no longer have access". Restricted the 404 mapping to P2025 (record not found) only; everything else returns 500 and stays on the retry path.
- **`keepalive` flush:** AI's review note said a reliable tab-close flush requires `sendBeacon` and an API shape change. That is incorrect — `fetch` with `keepalive: true` works with PATCH. Corrected and used that instead.
- **Save status visibility:** AI's review skipped a direct question about whether save status was visible in the UI. It was not: the status was rendered inside the scrollable page canvas, hidden when the user scrolled down. Moved it to the sticky header.

## How I verified correctness, UX quality and reliability

- Ran `npm test` and `npx tsc --noEmit` after every phase; fixed all errors before moving on
- Ran `npm run build` locally before every commit after the config-overwrite incident
- Tested access control manually: shared editors see 403 on owner-only actions; strangers see 404
- Tested access revocation mid-session with two browsers (normal + incognito, different cookie jars): typed into the editor in one, removed access in the other, confirmed the "you no longer have access" banner appeared on the next autosave
- Tested file import with the three samples in `samples/` and with edge cases: a dotfile (`.docx`), a file with a whitespace-only stem, an oversized file, an unsupported extension
- Reviewed every API route for consistent `{ error }` JSON responses and correct HTTP status codes
