# nomy-pos

[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15-000?logo=next.js)](https://nextjs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

Internal inventory and order management system built for a retail jewelry business. Handles purchase order ingestion from Excel files, tracks pending items across orders, and flags duplicate entries before they cause downstream problems.

## What It Does

The business receives supplier orders as Excel spreadsheets with a specific multi-sheet format. This app parses those files, validates each line against a Zod schema, upserts products by supplier code, and creates pending item records. When a product already has open pending quantities, the system blocks the duplicate and adds it to a watchlist with the reason.

A dashboard shows order stats, recent uploads, and quick access to the upload workflow.

## Tech Stack

- **Framework:** Next.js 15 (App Router, Turbopack, React Server Components)
- **Database:** SQLite via Prisma ORM (7 models, full migration history)
- **Auth:** Clerk (middleware-based route protection)
- **UI:** shadcn/ui components, Radix primitives, Tailwind CSS
- **Data:** TanStack Table, Recharts, xlsx parser
- **Validation:** Zod schemas for both upload payloads and CLI options
- **CLI:** Standalone Excel parser (runs outside the web app via `tsx`)

## Key Features

- Drag-and-drop Excel upload with multi-sheet parsing
- Automatic duplicate detection against open pending quantities
- Watchlist tracking for blocked order attempts with clear reasons
- Per-order detail view showing accepted, blocked, and errored lines
- Standalone CLI tool for testing Excel parsing without the web server
- Product upsert by supplier code (avoids manual catalog maintenance)

## Getting Started

```bash
git clone https://github.com/behagoras/nomy-pos.git
cd nomy-pos
pnpm install
pnpm prisma generate
pnpm prisma migrate dev
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Requires Node.js 18+ and pnpm.

## Project Structure

```
app/
  api/notes/         Upload endpoint (POST)
  api/receiving/     Receiving workflow (V2)
  notes/             Notes list, detail, upload pages
  gheller-orders/    Order management view
components/
  ui/                shadcn/ui primitives (Button, Card, Table, etc.)
  tables/            TanStack Table with column defs
  notes/             Note-specific components (line table, summary card)
  upload/            File dropzone
lib/
  excel/             Parser + utilities for supplier spreadsheets
  services/          Business logic (product service)
  validations/       Zod schemas
prisma/
  schema.prisma      7 models: Product, OrderNote, OrderLine, PendingItem, etc.
  data/app.db        Local SQLite database
```

## License

Proprietary. Internal use only.
