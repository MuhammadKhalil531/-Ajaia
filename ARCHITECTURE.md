# Architecture

## Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | Next.js 16 App Router | Server components for data fetching without a separate API round-trip; file-based routing; Vercel-native |
| Database | Neon Postgres via Prisma 6 | Serverless Postgres with connection pooling; free tier for reviewers; Prisma gives type-safe queries and migrations |
| Editor | TipTap 3 (StarterKit) | Mature ProseMirror wrapper; StarterKit v3 bundles Underline so no extra extension needed; `immediatelyRender: false` avoids SSR hydration errors |
| Styling | Tailwind v4 | Utility-first; v4 uses a Turbopack loader instead of PostCSS, wired in `next.config.ts` |
| Validation | Zod 4 | Schema validation on every API route body |
| Testing | Vitest | Fast; works without a Next.js build; covers pure logic (access rules, file conversion) |

## Data model

```
User          id, email (unique), name, createdAt
Document      id, title, content (Text), ownerId → User, createdAt, updatedAt
DocumentShare id, documentId → Document (cascade), userId → User (cascade)
              @@unique([documentId, userId])
```

Documents store TipTap's HTML output directly in Postgres. No JSON AST, no separate content table.

## Access model

Access logic lives in pure functions in `src/lib/access.ts` (no DB calls, fully unit-tested):

- `canView(doc, shares, userId)` — true if owner or in shares
- `canEdit(doc, shares, userId)` — same as `canView` (all collaborators can edit)
- `canManage(doc, userId)` — true only for the owner (share, unshare, delete)

API routes enforce a two-tier response:
- **404** for users with no access at all — document existence is not revealed
- **403** for shared editors attempting owner-only actions — they already know the document exists

Server pages (home, editor) read Prisma directly rather than calling the API routes, avoiding an extra round-trip while applying the same access checks.

## Persistence and autosave

The editor debounces content saves at 800 ms. On each keypress:
1. `pendingHtmlRef` is set to the current HTML
2. The debounce timer resets
3. When the timer fires, `pendingHtmlRef` is cleared and a `PATCH /api/documents/[id]` request is sent

Two flush paths exist to avoid lost updates:
- **SPA navigation (unmount):** the cleanup function fires `onSave` immediately if `pendingHtmlRef` is non-null
- **Tab close (`beforeunload`):** `fetch` is called with `keepalive: true`, allowing the browser to complete the request after the page unloads

Prisma errors are classified: P2025 (record not found) → 404 → "access revoked" banner; any other error → 500 → retry path, so a Neon cold-start timeout does not falsely revoke access.

## File import pipeline

`POST /api/documents/import` (Node runtime, multipart):
1. Allowlist check: `.txt`, `.md`, `.docx` only
2. Size check: ≤ 4 MB (under Vercel's ~4.5 MB request body limit)
3. Conversion via `src/lib/import.ts`:
   - `.txt` → HTML-escaped paragraphs and `<br>` line breaks
   - `.md` → `marked.parse()`
   - `.docx` → `mammoth.convertToHtml()`
4. Title derived from filename (stem, trimmed, capped at 200 chars; falls back to "Imported document" for dotfiles or whitespace-only stems)
5. Document created and `{ id }` returned; client navigates to the new document

TipTap's schema drops any tags it does not recognise at render time, acting as a render-time sanitizer without a separate library. Direct API clients bypass this, which is noted as a known limitation.

## What I prioritized

The 4-hour timebox required hard cuts. I prioritized: correct access control (the security invariant), autosave reliability (the core UX promise), and a clean sharing flow. Everything else was deferred.

## Deliberately cut

- **Real-time collaboration** (WebSockets / CRDTs) — out of scope for the timebox; last-write-wins is documented
- **Comments and version history** — no data model for it
- **Roles beyond owner/editor** — the brief asked for two roles; more would need schema changes
- **Real authentication** — mock auth is an intentional, documented scope cut
- **Email notifications on share** — no email provider wired up

## What I'd build next (2–4 more hours)

1. **Real auth** — NextAuth with email magic link or OAuth; remove the cookie userId picker
2. **Server-side HTML sanitization** — DOMPurify (server-side via jsdom) for content submitted directly to the API, not via TipTap
3. **Viewer role** — read-only collaborators; a third tier in `canEdit`
4. **Version history** — append-only `DocumentVersion` table; restore from any snapshot
5. **Playwright e2e test** — cover the share flow: Alice shares with Bob, Bob edits, Alice revokes, Bob sees the banner
6. **Export** — Markdown (reverse TipTap HTML) and PDF (Puppeteer or a headless render)
