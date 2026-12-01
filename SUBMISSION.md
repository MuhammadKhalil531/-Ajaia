# Submission

## Live URL

https://ajaia-docs-khaki-zeta.vercel.app

## Test accounts

| Name | Email | Role on seeded doc |
|------|-------|-------------------|
| Alice | alice@ajaia.dev | Owner |
| Bob | bob@ajaia.dev | Editor (shared) |
| Carol | carol@ajaia.dev | No access |

Authentication is mocked — select a user on the home page. No passwords.

## Checklist

| Item | Location |
|------|----------|
| Source code | `src/`, `prisma/` |
| README (setup, features, limitations) | `README.md` |
| Architecture notes | `ARCHITECTURE.md` |
| AI workflow log | `AI_WORKFLOW.md` |
| Video URL | `VIDEO_URL.txt` |
| Import test samples | `samples/` (meeting-notes.txt, project-plan.md, proposal.docx) |

## Status

### Works end to end

- Create, edit, and delete documents
- Rich-text editing (Bold, Italic, Underline, H1, H2, Paragraph, Bullet list, Numbered list, Undo/Redo)
- Autosave with status indicator ("Saving… / Saved / Couldn't save"); flushes on navigation and tab close
- Share a document by email; view and remove collaborators
- Access revocation mid-session: banner shown, retries stopped
- File import: `.txt`, `.md`, `.docx` up to 4 MB
- "Shared with N" indicator on the home page for owned documents
- Responsive, Google Docs-like layout

### Incomplete / known limitations

- Authentication is mocked (no passwords, no sessions beyond a cookie)
- No real-time collaboration (last write wins)
- No version history
- No viewer role (all collaborators can edit)
- No email notifications on share
- No export
- TipTap sanitizes imported HTML at render time; direct API clients bypass this

### What's next

See `ARCHITECTURE.md` — "What I'd build next (2–4 more hours)".
