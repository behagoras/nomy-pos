# Inventory & Order Control MVP - Implementation Plan

## Phase 1: Upload Workflow (V1 - Current Focus)

### 1. Excel Parser & Validation

**Files to create:**
- `lib/excel/parser.ts` - Parse Gheller pedido Excel files
- `lib/validations/note-schema.ts` - Zod validation schemas

**Parser Requirements:**
- Skip header rows (0-2), parse data starting from row 3
- Extract fields:
  - `numeroDeBolsa` (N° Bol) - string, optional
  - `quantity` (CANT.) - number, required, > 0
  - `codeGheller` (CLAVE) - string, required, trimmed, uppercase
  - `description` (DESCRIPCION) - string
  - `codeNomy` (CÓDIGO) - string, optional
- Handle multi-sheet Excel files (NOTA 1, NOTA 2, HOJA 1, etc.)
- Handle edge cases:
  - Complex quantity formats: "40/20, 45/20" → parse first numeric or flag for review
  - Missing CLAVE codes → skip with validation error
  - Empty rows → skip silently
  - Multi-line descriptions → preserve

**Validation Schema:**
```typescript
{
  numeroDeBolsa: z.string().optional(),
  quantity: z.number().positive(),
  codeGheller: z.string().min(1).transform(s => s.trim().toUpperCase()),
  description: z.string(),
  codeNomy: z.string().optional(),
  rowNumber: z.number() // for error reporting
}
```

---

### 2. Upload API Route

**File:** `app/api/notes/upload/route.ts`

**Flow:**
1. Accept FormData with Excel file + metadata (noteType: "pedido")
2. Validate file type (.xlsx, .xls)
3. Generate unique filename: `YYYY-MM-DD-HHmmss-{original}.xlsx`
4. Save to `data/uploads/notes/`
5. Create `FileUpload` record in database
6. Parse all sheets using excel parser
7. For each valid row:
   - Normalize `codeGheller` (trim, uppercase)
   - **Upsert Product** by `codeGheller`:
     ```typescript
     await prisma.product.upsert({
       where: { codeGheller },
       update: { description, codeNomy, updatedAt: new Date() },
       create: { codeGheller, description, codeNomy }
     })
     ```
   - Create/Get `OrderNote` (one per upload)
   - Create `OrderLine` linked to OrderNote and Product
   - **Duplicate Detection:**
     ```typescript
     const existingPending = await prisma.pendingItem.findFirst({
       where: { productId, remainingQty: { gt: 0 } },
       include: { orderLine: { include: { orderNote: true } } }
     })
     
     if (existingPending) {
       // BLOCKED - Create WatchlistItem
       await prisma.watchlistItem.create({
         data: {
           productId,
           attemptedNote: currentNote.fileName,
           reason: `Duplicate: ${existingPending.remainingQty} pending from ${existingPending.orderLine.orderNote.fileName}`,
           status: "open"
         }
       })
     } else {
       // ACCEPTED - Create PendingItem
       await prisma.pendingItem.create({
         data: {
           orderLineId: newOrderLine.id,
           productId,
           remainingQty: quantity
         }
       })
     }
     ```
8. Return summary:
   ```typescript
   {
     success: true,
     noteId: string,
     summary: {
       totalRows: number,
       accepted: number,
       blocked: number,
       errors: number
     },
     acceptedLines: Array<{ rowNumber, codeGheller, description, quantity }>,
     blockedLines: Array<{ rowNumber, codeGheller, description, quantity, reason, originalNote }>,
     errors: Array<{ rowNumber, field, message }>
   }
   ```

---

### 3. Upload UI

**File:** `app/notes/upload/page.tsx`

**Components:**
- File dropzone (use `components/upload/file-dropzone.tsx`)
- Note type selector (default: "pedido", disabled for V1)
- File preview section (name, size, type)
- Upload button with loading state
- Results display (summary cards + tables)

**User Flow:**
1. Drag & drop or click to select Excel file
2. Preview file metadata
3. Click "Upload & Process"
4. Show loading spinner during processing
5. Display results:
   - Summary cards: Total, Accepted (green), Blocked (yellow), Errors (red)
   - Accepted lines table
   - Blocked lines table with reason and original note
   - Validation errors table with row numbers
6. Action buttons:
   - "View Note Detail" → navigate to `/notes/{noteId}`
   - "Upload Another" → reset form

---

### 4. Notes List & Detail

**File:** `app/notes/page.tsx`

**Query:**
```typescript
const notes = await prisma.orderNote.findMany({
  include: {
    lines: {
      include: {
        pendingItem: true
      }
    },
    _count: {
      select: { lines: true }
    }
  },
  orderBy: { createdAt: 'desc' }
})
```

**Display:**
- Table with columns:
  - Filename
  - Note Type
  - Status
  - Date
  - Total Lines
  - Accepted (lines with PendingItem)
  - Blocked (WatchlistItem count for this note)
- Click row → navigate to `/notes/{id}`

**File:** `app/notes/[id]/page.tsx`

**Query:**
```typescript
const note = await prisma.orderNote.findUnique({
  where: { id },
  include: {
    lines: {
      include: {
        product: true,
        pendingItem: true,
        receivedItems: true
      }
    }
  }
})

const blockedItems = await prisma.watchlistItem.findMany({
  where: { attemptedNote: note.fileName },
  include: { product: true }
})
```

**Display:**
- **Header Section:**
  - Filename, date, status
  - Summary stats (total, accepted, blocked)
- **Accepted Lines Table:**
  - N° Bolsa | Code Gheller | Code Nomy | Description | Qty Ordered | Qty Pending
- **Blocked Lines Table:**
  - Code Gheller | Description | Qty Attempted | Reason | Status
- **Actions:**
  - "Quick Receive" button (placeholder for V2)

---

### 5. Database Utilities

**File:** `lib/db.ts`
```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: ['error', 'warn'],
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

**File:** `lib/services/product-service.ts`
```typescript
export async function upsertProduct(data: {
  codeGheller: string
  description: string
  codeNomy?: string
}) {
  return await prisma.product.upsert({
    where: { codeGheller: data.codeGheller },
    update: {
      description: data.description,
      codeNomy: data.codeNomy,
      updatedAt: new Date()
    },
    create: {
      codeGheller: data.codeGheller,
      description: data.description,
      codeNomy: data.codeNomy
    }
  })
}
```

**File:** `lib/services/pending-service.ts`
```typescript
export async function checkDuplicate(productId: string) {
  return await prisma.pendingItem.findFirst({
    where: {
      productId,
      remainingQty: { gt: 0 }
    },
    include: {
      orderLine: {
        include: {
          orderNote: true
        }
      }
    }
  })
}

export async function createPendingItem(data: {
  orderLineId: string
  productId: string
  remainingQty: number
}) {
  return await prisma.pendingItem.create({ data })
}

export async function createWatchlistItem(data: {
  productId: string
  attemptedNote: string
  reason: string
}) {
  return await prisma.watchlistItem.create({
    data: {
      ...data,
      status: 'open'
    }
  })
}
```

---

### 6. UI Components

**File:** `app/layout.tsx`
- Add sidebar navigation with links:
  - Home (/)
  - Upload Note (/notes/upload)
  - Notes List (/notes)
  - Reports (/reports) - disabled/grayed out for V1
- Style with Tailwind
- Use ShadCN components

**File:** `components/upload/file-dropzone.tsx`
- Drag & drop zone
- File input (hidden)
- Accept: .xlsx, .xls
- Show file preview after selection
- Props: onFileSelect, accept, maxSize

**File:** `components/notes/line-table.tsx`
- Reusable table component
- Props: columns, data, variant (accepted/blocked)
- Use ShadCN Table component
- Sortable columns
- Pagination (future)

**File:** `components/notes/summary-card.tsx`
- Display summary stats
- Props: title, value, icon, variant (success/warning/error)
- Use ShadCN Card component

---

## Phase 2: Receiving & Reports (V2 - Future)

### V2.1: Receiving Flow

**Goal:** Allow user to receive pending items and update quantities

**File:** `app/api/receiving/route.ts` (POST)

**Logic:**
1. Accept: `{ orderLineId, receivedQty, remarks }`
2. Validate: receivedQty <= pendingItem.remainingQty
3. Create `ReceivedItem` record
4. Update `PendingItem.remainingQty -= receivedQty`
5. If remainingQty === 0, delete `PendingItem`
6. Check if product has any remaining pending items
7. If no pending items for product, clear all open `WatchlistItem` for that product:
   ```typescript
   await prisma.watchlistItem.updateMany({
     where: { productId, status: 'open' },
     data: { status: 'cleared', clearedAt: new Date() }
   })
   ```

**File:** `app/receiving/page.tsx`
- Search bar: by note ID or product code
- Display pending lines with receive form
- Input: receivedQty (default: remainingQty, max: remainingQty)
- Textarea: remarks (optional)
- Submit → POST to API
- Success: update UI, show toast

---

### V2.2: Reports & Charts

**File:** `app/api/reports/pending-aging/route.ts` (GET)

**Logic:**
```typescript
const now = new Date()
const buckets = {
  '0-7d': [],
  '8-14d': [],
  '15-30d': [],
  '30+d': []
}

const pendingItems = await prisma.pendingItem.findMany({
  include: { orderLine: true }
})

pendingItems.forEach(item => {
  const daysOld = Math.floor(
    (now.getTime() - item.createdAt.getTime()) / (1000 * 60 * 60 * 24)
  )
  
  if (daysOld <= 7) buckets['0-7d'].push(item)
  else if (daysOld <= 14) buckets['8-14d'].push(item)
  else if (daysOld <= 30) buckets['15-30d'].push(item)
  else buckets['30+d'].push(item)
})

return {
  buckets: Object.entries(buckets).map(([range, items]) => ({
    range,
    count: items.length,
    totalQty: items.reduce((sum, i) => sum + i.remainingQty, 0)
  }))
}
```

**File:** `app/reports/page.tsx`
- **Pending Aging Chart** (Recharts BarChart):
  - X-axis: Age ranges
  - Y-axis: Total pending quantity
  - Color: gradient based on age (green → yellow → red)
- **Note Progress Chart** (Recharts BarChart):
  - X-axis: Note filenames
  - Y-axis: Quantity
  - Stacked bars: Pending (yellow) + Received (green)
- **Top Products** (placeholder for sales data)

---

### V2.3: Sales Import (Optional)

**File:** `app/api/sales/import/route.ts` (POST)

**Logic:**
1. Accept CSV file with columns: productCode, qty, price, soldAt
2. Parse CSV
3. For each row:
   - Find product by codeGheller or codeNomy
   - If not found, skip with warning
   - Create Sale record
4. Return summary

**File:** `app/reports/page.tsx` (enhanced)
- Add Top Products section
- Query: aggregate sales by product, order by qty DESC
- Display: table or bar chart

---

## Technical Implementation Notes

### Excel Parsing Strategy

**Library:** `xlsx` (already installed)

**Code Structure:**
```typescript
import * as XLSX from 'xlsx'

export function parseGhellerPedido(filePath: string) {
  const workbook = XLSX.readFile(filePath)
  const results: ParsedRow[] = []
  const errors: ValidationError[] = []
  
  // Process each sheet
  workbook.SheetNames.forEach(sheetName => {
    const sheet = workbook.Sheets[sheetName]
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
    
    // Skip header rows (0-2), start from row 3
    for (let i = 3; i < data.length; i++) {
      const row = data[i] as any[]
      
      // Skip empty rows
      if (!row || row.every(cell => !cell)) continue
      
      // Extract fields based on column positions
      const parsed = {
        rowNumber: i + 1,
        numeroDeBolsa: String(row[0] || ''),
        quantity: parseQuantity(row[1]),
        codeGheller: String(row[2] || '').trim().toUpperCase(),
        description: String(row[3] || ''),
        codeNomy: String(row[4] || '').trim()
      }
      
      // Validate with Zod
      const validation = rowSchema.safeParse(parsed)
      
      if (validation.success) {
        results.push(validation.data)
      } else {
        errors.push({
          rowNumber: i + 1,
          errors: validation.error.errors
        })
      }
    }
  })
  
  return { results, errors }
}

function parseQuantity(value: any): number | null {
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    // Handle complex formats: "40/20, 45/20" → extract first number
    const match = value.match(/\d+/)
    return match ? parseInt(match[0]) : null
  }
  return null
}
```

### Duplicate Detection Edge Cases

**Scenario 1:** Product ordered in Note 1, partially received, ordered again in Note 2
- Note 1: Product A, qty 100, PendingItem.remainingQty = 100
- Receive 50 from Note 1: PendingItem.remainingQty = 50
- Note 2: Product A, qty 20 → **BLOCKED** (remainingQty > 0)

**Scenario 2:** Product ordered in Note 1, fully received, ordered again in Note 2
- Note 1: Product A, qty 100, PendingItem.remainingQty = 100
- Receive 100 from Note 1: PendingItem deleted (remainingQty = 0)
- Note 2: Product A, qty 20 → **ACCEPTED** (no pending items)

**Scenario 3:** Same product ordered multiple times in single note
- Note 1, Line 1: Product A, qty 50
- Note 1, Line 2: Product A, qty 30
- **Behavior:** Both lines create separate OrderLines and PendingItems
- **Future enhancement:** Consolidate within same note

---

## File Structure (Complete)

```
/Users/nomy-lombrozo/git/nomy-database/
├── app/
│   ├── api/
│   │   ├── notes/
│   │   │   └── upload/
│   │   │       └── route.ts          # V1: Upload endpoint
│   │   ├── receiving/
│   │   │   └── route.ts              # V2: Receiving endpoint
│   │   └── reports/
│   │       └── pending-aging/
│   │           └── route.ts          # V2: Reports API
│   ├── notes/
│   │   ├── page.tsx                  # V1: Notes list
│   │   ├── upload/
│   │   │   └── page.tsx              # V1: Upload UI
│   │   └── [id]/
│   │       └── page.tsx              # V1: Note detail
│   ├── receiving/
│   │   └── page.tsx                  # V2: Receiving UI
│   ├── reports/
│   │   └── page.tsx                  # V2: Reports & charts
│   ├── layout.tsx                    # V1: Navigation sidebar
│   ├── page.tsx                      # V1: Dashboard home
│   └── globals.css                   # Tailwind styles
├── components/
│   ├── ui/                           # ShadCN components (already exist)
│   ├── upload/
│   │   └── file-dropzone.tsx        # V1: File upload component
│   └── notes/
│       ├── line-table.tsx           # V1: Reusable table
│       └── summary-card.tsx         # V1: Stats card
├── lib/
│   ├── db.ts                         # V1: Prisma client singleton
│   ├── utils.ts                      # Existing utility functions
│   ├── excel/
│   │   └── parser.ts                 # V1: Excel parsing logic
│   ├── validations/
│   │   └── note-schema.ts            # V1: Zod schemas
│   └── services/
│       ├── product-service.ts        # V1: Product operations
│       └── pending-service.ts        # V1: Pending/watchlist operations
├── docs/
│   ├── SCOPE.md                      # ✅ Project scope document
│   └── PLAN.md                       # ✅ This plan document
├── data/
│   ├── uploads/
│   │   └── notes/                    # Uploaded Excel files
│   └── photos/                       # Product photos (V2)
├── prisma/
│   ├── schema.prisma                 # ✅ Database schema
│   ├── migrations/                   # ✅ Migration history
│   └── data/
│       └── app.db                    # ✅ SQLite database
├── package.json                      # ✅ Dependencies
└── tsconfig.json                     # ✅ TypeScript config
```

---

## Implementation Checklist (V1)

### Phase 1.1: Foundation
- [x] Create docs/ directory
- [x] Create SCOPE.md
- [x] Create PLAN.md
- [ ] Create lib/ subdirectories (excel, validations, services)
- [ ] Create Prisma client singleton (lib/db.ts)

### Phase 1.2: Core Services
- [ ] Build Excel parser (lib/excel/parser.ts)
- [ ] Create Zod validation schemas (lib/validations/note-schema.ts)
- [ ] Create product service (lib/services/product-service.ts)
- [ ] Create pending service (lib/services/pending-service.ts)

### Phase 1.3: Upload System
- [ ] Create upload API route (app/api/notes/upload/route.ts)
- [ ] Test API with Postman/curl
- [ ] Create file dropzone component (components/upload/file-dropzone.tsx)
- [ ] Create upload page UI (app/notes/upload/page.tsx)
- [ ] Test end-to-end upload flow

### Phase 1.4: Notes Management
- [ ] Create notes list page (app/notes/page.tsx)
- [ ] Create note detail page (app/notes/[id]/page.tsx)
- [ ] Create line table component (components/notes/line-table.tsx)
- [ ] Create summary card component (components/notes/summary-card.tsx)

### Phase 1.5: Navigation & Polish
- [ ] Update layout with sidebar navigation (app/layout.tsx)
- [ ] Create dashboard home page (app/page.tsx)
- [ ] Test with real Gheller pedido files
- [ ] Handle edge cases and error scenarios
- [ ] Update README with setup instructions

---

## Testing Strategy

### Unit Tests (Future)
- Excel parser with various file formats
- Validation schemas with edge cases
- Service functions (upsert, duplicate detection)

### Integration Tests (Manual for V1)
1. **Test 1: Basic Upload**
   - File: Single sheet, 10 unique products
   - Expected: 10 accepted, 0 blocked, 0 errors

2. **Test 2: Duplicate Detection**
   - File 1: Product A, qty 50
   - File 2: Product A, qty 30
   - Expected: File 2 line blocked, WatchlistItem created

3. **Test 3: Multi-Sheet**
   - File: 2 sheets, 5 products each
   - Expected: 10 OrderLines created

4. **Test 4: Validation Errors**
   - File: Missing CLAVE in 3 rows
   - Expected: Valid rows accepted, 3 errors reported

5. **Test 5: Complex Quantities**
   - File: "40/20, 45/20" format
   - Expected: Parse first value or flag for review

### E2E Flow (Manual)
1. Start app: `pnpm dev`
2. Navigate to Upload page
3. Upload real Gheller pedido file
4. Verify summary shows correct counts
5. Click "View Note Detail"
6. Verify accepted and blocked tables display correctly
7. Navigate to Notes List
8. Verify all notes are listed
9. Test navigation between pages

---

## Deployment (Local)

### Setup Steps
```bash
# Install dependencies
pnpm install

# Generate Prisma client
pnpm prisma generate

# Run migrations
pnpm prisma migrate dev

# Start dev server
pnpm dev
```

### Database Backup
```bash
# Backup SQLite database
cp prisma/data/app.db prisma/data/app.db.backup-$(date +%Y%m%d)

# Backup uploads
cp -r data/uploads data/uploads.backup-$(date +%Y%m%d)
```

---

## Version History

- **V1.0** (Current) - Upload workflow, duplicate detection, notes management
- **V2.0** (Planned) - Receiving flow, reports, charts
- **V3.0** (Future) - Client notes, photos, advanced features

---

## Document Metadata

- **Author:** Development Team
- **Created:** October 14, 2025
- **Last Updated:** October 14, 2025
- **Status:** In Progress (V1)
- **Next Review:** After V1 completion

