# AI Workflow Note

## Tools used
- Claude (chat): breaking down the brief, scoping, planning, reviewing AI output
- Claude Code / Cursor: code generation inside the repo

## Log
- **Scoping:** Used Claude to turn the brief into a prioritized plan. Cut real-time collaboration, comments, version history and role-based permissions to protect core quality within 240 min.
- **Stack decision:** Next.js + Prisma + Neon Postgres on Vercel: one repo, one deploy, free for reviewers. Rejected SQLite because Vercel's filesystem is ephemeral, so data would not persist.
- **Version pin:** Pinned Prisma to v6 to avoid v7 config changes eating into the timebox.
- **Dependency fix:** vitest@5 peer-required @types/node>=22; bumped types instead of using --legacy-peer-deps. Disabled Next 16 cacheComponents since cookie-based auth makes pages dynamic anyway.
- **Decomposition:** Split the build into phase prompts (backend foundation → editor UI → upload → sharing UI → tests/docs) instead of one "build the app" prompt, so each AI output is small enough to review properly.
- **Access rule decided by me, not the AI:** shared users can edit; only owners can share/delete. Return 404 (not 403) to non-members so document IDs aren't discoverable.
- **Rejected AI output:** AI returned 404 to shared editors on owner-only actions. That hides nothing (they already see the doc) and gives a confusing UX. Changed to 403 with a clear message; 404 kept only for users with no access.
- **Caught AI config miss:** AI removed `cacheComponents` but left `partialPrefetching`, which depends on it, and the Vercel build failed. Fixed the config, and since then I run `npm run build` locally before every push.
- **Reviewed AI architecture choice:** AI rendered home/editor as server components reading Prisma directly instead of calling my API. Kept it (fewer round trips, same access check via `canView`), and documented it.
- **Over-broad fix caught in testing:** My config fix replaced next.config.ts wholesale and silently removed the Tailwind turbopack wiring, so the build passed but the UI lost all styles. Caught it in manual UI testing and restored the original config from git history. Lesson: edit the one failing line, don't overwrite the whole file, and check the UI, not just the build.
- **File import decisions (mine):** Limited to .txt/.md/.docx with a 4 MB cap (under Vercel's ~4.5 MB request limit). No sanitizer library: content is only rendered through TipTap, whose schema drops unsupported tags like <script>. The AI wrote the converters; I chose the limits and the security reasoning.
- **Reviewer-friendly test data:** Added a `samples/` folder (.txt, .md, .docx) so reviewers can test import without making their own files.
- **Edge case I specified:** asked AI to handle access revoked mid-session (stop autosave retries, show a banner) instead of retrying forever. Verified it with two browser sessions (normal + incognito), since the mock-auth cookie is per-browser.
- **Edge case I specified:** asked AI to handle access revoked mid-session (stop autosave retries, show a banner) instead of retrying forever. Verified it with two browser sessions (normal + incognito), since the mock-auth cookie is per-browser.