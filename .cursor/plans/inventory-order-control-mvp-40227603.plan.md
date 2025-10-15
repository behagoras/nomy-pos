<!-- 40227603-6560-4c45-ae8b-2f90bcfb3b9d 82a3b567-fbd1-4aba-ac20-247a5e661713 -->
# Inventory & Order Control MVP – Updated Plan (V1 Complete)

## Status

V1 upload workflow and notes management are implemented and verified end‑to‑end. This plan marks V1 items as completed and defines focused next steps for V2.

## V1 Deliverables (Completed)

- [x] Excel parser with multi‑sheet support and Zod validation (`lib/excel/parser.ts`, `lib/validations/note-schema.ts`)
- [x] Upload API with duplicate detection (buffer parsing, pending/watchlist logic) (`app/api/notes/upload/route.ts`)
- [x] Upload UI with file dropzone, summary, JSON/tables toggle (`app/notes/upload/page.tsx`)
- [x] Notes list page with clickable rows and actions (`app/notes/page.tsx`)
- [x] Note detail page with accepted/blocked sections + actions (`app/notes/[id]/page.tsx`)
- [x] Layout with sidebar navigation (`app/layout.tsx`)
- [x] Reusable components: dropzone, tables (TanStack), summary cards, actions
- [x] Minimal CLI using production parser (`standalone.ts`)
- [x] Download original file + delete note (cascade and file removal)

## V2 Scope (Next)

- Receiving flow: update pending quantities, clear watchlist when resolved.
- Reporting: pending aging and per‑note progress; basic charts.
- Hardening: small DX/UX improvements and smoke tests.

## Notes on Architecture

- Parser returns structured metadata and supports DEBUG logging across UI/CLI.
- Duplicate detection blocks any product with remaining pending qty from any prior note.
- All destructive operations run in transactions; physical files are cleaned up best‑effort.

## Acceptance

- Uploading any provided Gheller pedido yields valid rows and errors consistent with CLI output.
- Notes can be viewed, downloaded, and deleted; blocked items reflect true pending state.
- CLI and UI use identical parser logic (no duplication).

### To-dos

- [ ] Add receiving API: POST /api/receiving to decrement PendingItem and log ReceivedItem
- [ ] Create receiving UI page with search and receive form
- [ ] Auto-clear open WatchlistItem when product has no pending
- [ ] Add pending aging API that buckets PendingItem by age
- [ ] Create reports page with aging and per-note progress charts
- [ ] Update README with V2 usage (receiving, reports) and CLI notes
- [ ] Add smoke tests for parser and upload route
- [ ] Polish error messages and empty states across tables