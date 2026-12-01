# Ajaia Docs

A lightweight collaborative document editor — Google Docs-lite — built as a timed 4-hour assessment. It supports creating, editing, and sharing rich-text documents, importing files, and viewing who has access, all with a clean Google Docs-inspired interface.

**Live:** https://ajaia-docs-khaki-zeta.vercel.app

---

## Test accounts

Authentication is mocked (no passwords). On the home page, pick a user from the list.

| Name | Email | Notes |
|------|-------|-------|
| Alice | alice@ajaia.dev | Owns the seeded "Welcome to Ajaia Docs" doc |
| Bob | bob@ajaia.dev | Has the seeded doc shared with them |
| Carol | carol@ajaia.dev | No documents initially |

The seeded document is owned by Alice and shared with Bob. Log in as Bob to see the shared-with-me view.

---

## Features

- **Document list** — owned docs and docs shared with you, with relative timestamps and a "Shared with N" indicator
- **Rich-text editor** — TipTap with Bold, Italic, Underline, H1, H2, Paragraph, Bullet list, Numbered list, Undo/Redo
- **Autosave** — debounced at 800 ms; flushes on SPA navigation and on tab close (`keepalive`); shows "Saving… / Saved / Couldn't save" in the header
- **Sharing** — owner can share by email, see collaborators, and remove them; shared editors can edit content and title but cannot share or delete
- **Access revoked mid-session** — if access is removed while the editor is open, autosave stops and a banner appears
- **File import** — `.txt`, `.md`, `.docx` up to 4 MB; creates a new document with the filename as title

### Import samples

The `samples/` folder contains `meeting-notes.txt`, `project-plan.md`, and `proposal.docx` to test file import without preparing your own files.

---

## Local setup

**Prerequisites:** Node 20+, a free [Neon](https://neon.tech) Postgres project.

```bash
git clone <repo>
cd ajaia-docs
npm install

# Copy and fill in your Neon connection strings
cp .env.example .env
# Edit .env: set DATABASE_URL (pooled) and DATABASE_URL_UNPOOLED (direct)

npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | What it does |
|---------|-------------|
| `npm run dev` | Start dev server (Turbopack) |
| `npm test` | Run Vitest unit tests |
| `npm run build` | `prisma migrate deploy` + Next.js production build |
| `npx prisma db seed` | Seed alice, bob, carol and the sample document |

### Environment variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon pooled connection string |
| `DATABASE_URL_UNPOOLED` | Neon direct (non-pooled) connection string |

> **Note:** The free Neon database auto-suspends after inactivity. The first request after an idle period may take a few seconds while it cold-starts.

---

## Known limitations

- **Mock auth only** — the "log in as" picker sets an httpOnly cookie with no password check. Intentional scope cut for this assessment.
- **No real-time collaboration** — two editors on the same document will overwrite each other's changes on save (last write wins).
- **No version history** — there is no undo across sessions; only in-session TipTap undo.
- **No viewer role** — all collaborators can edit; only owners can share or delete.
- **No email notifications** — sharing sends no emails.
- **Tab-close flush is best-effort** — `fetch` with `keepalive` is reliable in modern browsers but not guaranteed in all environments.
