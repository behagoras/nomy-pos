# Inventory & Order Control MVP - Scope Document

## 1. Project Overview

**Name:** Inventory & Order Control MVP  
**Goal:** Centralize Gheller order notes (pedidos), block duplicates based on pending items, track order lines, and provide lightweight reporting capabilities.  
**Run Mode:** Local desktop server on developer's machine  
**Technology Stack:**
- Next.js 15 (App Router)
- Prisma + SQLite
- TypeScript
- xlsx (Excel parsing)
- Zod (validation)
- Recharts (charts - V2)
- Tailwind CSS + ShadCN UI

**Storage:** Local filesystem for uploads and photos

---

## 2. Objectives and Success Criteria

### Objectives

1. Upload Excel notes (Gheller pedidos) and normalize them into a relational schema
2. Detect and block duplicates when a product already has pending quantity from a previous order
3. Track receiving to reduce pending quantities accurately (V2)
4. Provide simple, reliable charts for decision-making (V2)

### Success Criteria

- **V1 (Current):**
  - User can upload a Gheller pedido Excel file and immediately see which lines were accepted vs blocked
  - System creates Product records, OrderNote, OrderLines, and PendingItems
  - Duplicate detection works: if product has pending quantity, new order is blocked and WatchlistItem is created
  - User can view list of all uploaded notes
  - User can view detail of a note showing accepted and blocked lines
  
- **V2 (Future):**
  - User can receive items and watch pending decrease in real-time
  - User can view pending aging and per-note progress in charts
  - All data is persisted locally with no external services

---

## 3. In Scope / Out of Scope

### In Scope (V1)

- Excel/CSV ingestion for Gheller pedidos through known templates
- Product upsert by `codeGheller` (primary key)
- Duplicate detection via PendingItem check
- Local storage for uploaded files in `data/uploads/notes/`
- Basic UI for upload, notes list, and note detail
- Validation with clear error messages
- Multi-sheet Excel support (NOTA 1, NOTA 2, HOJA 1, etc.)

### In Scope (V2 - Future)

- Receiving flow with partial quantities
- ReceivedItem tracking and PendingItem decrement
- Watchlist clearing when pending is fully received
- Basic dashboards with Recharts
- Pending aging report (0-7d, 8-14d, 15-30d, 30+d)
- Per-note progress report
- Sales CSV import (optional)
- Product photos upload and display

### Out of Scope (MVP)

- Authentication and roles
- Cloud storage or hosting
- Fuzzy matching by description when codes are missing
- Advanced analytics and forecasting
- Email parsing or supplier API integrations
- Client notes (notas) - only Gheller pedidos for V1
- Multi-user concurrent editing
- Real-time sync across devices

---

## 4. Assumptions and Constraints

### Assumptions

- Single user on a single machine
- Controlled Excel templates to reduce parser complexity
- Codes (`codeGheller`) are the source of truth for product identity
- Primary join on `codeGheller`, secondary on `codeNomy` (optional field)
- Photos are optional in MVP and stored locally when implemented
- User will manually handle edge cases like complex quantity formats

### Constraints

- No network access required (fully local)
- SQLite database limitations (single writer, no complex concurrent transactions)
- Excel files follow known Gheller pedido format
- No authentication or authorization (trust localhost user)
- Limited to macOS environment for development

---

## 5. Functional Requirements (V1)

### 5.1 Upload Notes

**Actor:** User

**Flow:**
1. Navigate to Upload page (`/notes/upload`)
2. Select Excel file (.xlsx, .xls)
3. Confirm note type: "pedido" (default)
4. Click "Upload" button
5. System processes file:
   - Saves file to `data/uploads/notes/YYYY-MM-DD-{filename}.xlsx`
   - Creates `FileUpload` record
   - Parses all sheets (NOTA 1, NOTA 2, HOJA 1, etc.)
   - Validates each row with Zod
   - Upserts `Product` by `codeGheller`
   - Creates `OrderNote` with status "pending"
   - Creates `OrderLine` records
   - For each line:
     - Queries `PendingItem` for this product
     - **If pending exists with `remainingQty > 0`:** Creates `WatchlistItem` (blocked)
     - **If no pending:** Creates `PendingItem` with `remainingQty = quantity`
6. System displays summary:
   - Total lines processed
   - Accepted lines count
   - Blocked lines count with details (product code, reason, original note)
   - Validation errors with row numbers

**Validation Rules:**
- `codeGheller` (CLAVE) must be non-empty string
- `quantity` (CANT.) must be numeric > 0
- `description` (DESCRIPCION) must be string
- `numeroDeBolsa` (N° Bol) optional
- `codeNomy` (CÓDIGO) optional

**Edge Cases:**
- Complex quantity formats ("40/20, 45/20") → Skip with warning or parse first value
- Missing CLAVE → Skip row with validation error
- Empty rows → Skip silently
- Multi-product rows ("GARGANTILLA: 20\nARete: 20") → Parse as single line, flag for manual review

### 5.2 View Notes List

**Actor:** User

**Flow:**
1. Navigate to Notes List page (`/notes`)
2. System displays table with all `OrderNote` records:
   - Filename
   - Note Type (pedido)
   - Status (pending, partial, received - V2)
   - Created Date
   - Line counts (total, accepted, blocked)
3. User clicks row → navigate to `/notes/{id}`

### 5.3 View Note Detail

**Actor:** User

**Flow:**
1. Navigate to Note Detail page (`/notes/{id}`)
2. System displays:
   - **Header:** Filename, date, status, summary stats
   - **Accepted Lines Table:**
     - N° Bolsa
     - Code Gheller
     - Code Nomy
     - Description
     - Quantity Ordered
     - Pending Quantity (from PendingItem)
   - **Blocked Lines Table:**
     - Code Gheller
     - Description
     - Quantity Attempted
     - Reason (duplicate)
     - Original Pending Note (reference to note where pending exists)
     - Status (open, cleared)

---

## 6. Non-Functional Requirements

### 6.1 Performance

- Upload and parse Excel files with up to 500 rows in < 10 seconds
- Notes list loads in < 2 seconds
- Note detail page loads in < 3 seconds

### 6.2 Reliability

- SQLite database provides ACID guarantees
- File uploads are atomic (temp file → final location)
- Validation errors don't prevent partial import (skip invalid rows)

### 6.3 Usability

- Clear error messages with row numbers
- Visual feedback during upload (loading state)
- Responsive design for desktop (1280px+ primary target)
- Keyboard navigation support

### 6.4 Maintainability

- TypeScript for type safety
- Prisma for type-safe database queries
- Zod for runtime validation
- Clear separation of concerns (parser, services, API, UI)
- Comprehensive inline documentation

---

## 7. Data Model Summary

### Core Entities

**Product**
- Primary key: `id` (cuid)
- Unique: `codeGheller` (indexed)
- Fields: `codeNomy`, `description`, `inventory`, `isActive`
- Relations: photos, orderLines, pendingItems, receivedItems, sales, watchlistItems

**OrderNote**
- Primary key: `id` (cuid)
- Fields: `fileName`, `noteType` (pedido/nota), `status`, `currency`, `createdBy`, dates
- Relations: lines (OrderLine[])

**OrderLine**
- Primary key: `id` (cuid)
- Foreign keys: `orderNoteId`, `productId`
- Fields: `numeroDeBolsa`, `quantity`, `unitPrice`, `codeGheller`, `codeNomy`, `description`, `remarks`
- Relations: orderNote, product, pendingItem (1:1), receivedItems

**PendingItem**
- Primary key: `id` (cuid)
- Unique foreign key: `orderLineId` (1:1 with OrderLine)
- Foreign key: `productId`
- Fields: `remainingQty`
- **Business Rule:** Only one PendingItem per OrderLine, but multiple PendingItems can exist per Product

**WatchlistItem**
- Primary key: `id` (cuid)
- Foreign key: `productId`
- Fields: `attemptedNote` (filename), `reason`, `status` (open/cleared), `createdAt`, `clearedAt`
- **Purpose:** Track blocked order attempts due to pending duplicates

**FileUpload**
- Primary key: `id` (cuid)
- Fields: `type`, `fileName`, `filePath`, `sizeBytes`, `uploadedAt`, `meta` (JSON)

---

## 8. Excel Template Specification

### Gheller Pedido Format

**File Structure:**
- Multiple sheets possible: "NOTA 1", "NOTA 2", "HOJA 1", "Hoja 1", etc.
- Parse all sheets in file

**Row Structure:**
- Row 0: Header with NOMBRE, PEDIDO number, FECHA, date
- Row 1: Optional (blank or address info)
- Row 2: Column headers
- Row 3+: Data rows

**Column Mapping:**
- **N° Bol** → `numeroDeBolsa` (string, optional)
- **CANT.** → `quantity` (number, required)
- **CLAVE** → `codeGheller` (string, required, trimmed, uppercase)
- **DESCRIPCION** → `description` (string)
- **CÓDIGO** or **CODIGO NOMY** → `codeNomy` (string, optional)
- **COSTO**, **TOTAL** → Ignored in V1

**Special Cases:**
- Empty rows → Skip
- Missing CLAVE → Skip with validation error
- Complex CANT. formats → Flag for manual review or parse first numeric value
- REF codes ("REF 01") → Treat as valid CLAVE if no standard code available

---

## 9. Core Workflows (V1)

### Upload Note Workflow

```
User uploads Excel file
  ↓
Save to data/uploads/notes/
  ↓
Create FileUpload record
  ↓
Parse all sheets with xlsx
  ↓
For each row (starting row 3):
  ↓
  Validate with Zod
    ├─ Invalid → Add to errors[], continue
    └─ Valid → Continue
  ↓
  Normalize codes (trim, uppercase)
  ↓
  Upsert Product by codeGheller
  ↓
  Create/Get OrderNote
  ↓
  Create OrderLine
  ↓
  Check for duplicate:
    Query PendingItem WHERE productId = X AND remainingQty > 0
    ├─ Found → Create WatchlistItem (blocked), skip PendingItem
    └─ Not Found → Create PendingItem with remainingQty = quantity
  ↓
Return summary to frontend
```

---

## 10. Duplicate Detection Logic (V1)

### Rule

**A product order line is considered a duplicate if:**
- The product (identified by `codeGheller`) has at least one `PendingItem` record with `remainingQty > 0`

### Behavior

**When duplicate detected:**
1. Do NOT create `PendingItem` for new line
2. DO create `WatchlistItem` with:
   - `productId`: The product being blocked
   - `attemptedNote`: Current note filename
   - `reason`: "Duplicate pending order"
   - `status`: "open"
   - Reference to original pending note (V2 enhancement)

**When duplicate cleared (V2):**
- After receiving all pending quantity for a product
- Delete `PendingItem` (remainingQty = 0)
- Update all `WatchlistItem` for that product: `status = "cleared"`, `clearedAt = now()`

### Rationale

Prevents ordering the same product before receiving the previous order. Ensures inventory planning accuracy and avoids over-ordering.

---

## 11. Deliverables and Milestones

### Milestone 1: Foundation (Current)
- ✅ Prisma schema defined
- ✅ SQLite database initialized
- ✅ Next.js app scaffold
- ✅ ShadCN UI components installed

### Milestone 2: Upload System (V1)
- [ ] Excel parser with multi-sheet support
- [ ] Zod validation schemas
- [ ] Database services (product, pending)
- [ ] Upload API endpoint
- [ ] Upload UI with file dropzone
- [ ] Summary display (accepted/blocked/errors)

### Milestone 3: Notes Management (V1)
- [ ] Notes list page
- [ ] Note detail page with accepted/blocked sections
- [ ] Navigation sidebar
- [ ] Reusable UI components

### Milestone 4: Testing & Polish (V1)
- [ ] Test with real Gheller pedido files
- [ ] Handle edge cases (complex quantities, missing codes)
- [ ] Error handling and user feedback
- [ ] Documentation updates

### Milestone 5: Receiving (V2 - Future)
- [ ] Receiving API endpoint
- [ ] Receiving UI
- [ ] PendingItem decrement logic
- [ ] Watchlist clearing

### Milestone 6: Reports (V2 - Future)
- [ ] Pending aging report
- [ ] Note progress charts
- [ ] Sales import (optional)

---

## 12. Acceptance Tests (V1)

### Test 1: Basic Upload
**Given:** A valid Gheller pedido Excel file with 10 unique products  
**When:** User uploads file  
**Then:** 
- 10 Products created/updated
- 1 OrderNote created with status "pending"
- 10 OrderLines created
- 10 PendingItems created (remainingQty = ordered quantity)
- 0 WatchlistItems created
- Summary shows: 10 accepted, 0 blocked, 0 errors

### Test 2: Duplicate Detection
**Given:** 
- Product "A123" has PendingItem with remainingQty = 20 from Note 1
- User uploads Note 2 with 10x Product "A123"
**When:** Upload is processed  
**Then:**
- Product "A123" is NOT updated (already exists)
- OrderLine created for Note 2
- NO new PendingItem created for Note 2 line
- WatchlistItem created with status "open", attemptedNote = "Note 2"
- Summary shows: 0 accepted, 1 blocked

### Test 3: Multi-Sheet Upload
**Given:** Excel file with "NOTA 1" and "NOTA 2" sheets, 5 products each  
**When:** User uploads file  
**Then:**
- 1 OrderNote created
- 10 OrderLines created (5 from each sheet)
- Summary shows total from both sheets

### Test 4: Validation Errors
**Given:** Excel with 3 valid rows, 2 rows with missing CLAVE  
**When:** Upload is processed  
**Then:**
- 3 Products/OrderLines/PendingItems created
- 2 validation errors returned with row numbers
- Summary shows: 3 accepted, 0 blocked, 2 errors

### Test 5: Notes List & Detail
**Given:** 3 OrderNotes exist in database  
**When:** User navigates to `/notes`  
**Then:** All 3 notes displayed in table  
**When:** User clicks Note 1  
**Then:** Detail page shows accepted and blocked lines

---

## 13. Risks and Mitigation

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Inconsistent Excel formats | High | Medium | Enforce templates, provide clear validation errors, skip malformed rows |
| Code mismatches between systems | Medium | Low | Normalize codes (trim, uppercase), use codeGheller as primary |
| Large file performance | Medium | Low | Process in batches, show progress indicator, limit to 1000 rows |
| Data loss | High | Low | SQLite ACID properties, file backups, no destructive operations in V1 |
| Complex quantity parsing | Medium | Medium | Flag for manual review, parse first value only, provide error context |
| User confusion on blocked items | Medium | Medium | Clear messaging, show original pending note reference, explain reason |

---

## 14. Future Phase Ideas (Post-V2)

- Authentication and multi-user support
- Fuzzy duplicate detection by description when codes missing
- Email ingestion for supplier confirmations
- Cloud storage and sync
- Mobile app for receiving
- Advanced analytics (reorder points, sales forecasting)
- Supplier integration APIs
- Barcode scanning for receiving
- Automated alerts for aging pending items
- Batch receiving operations
- Product photos and visual search
- Client notes (notas) support with different templates

---

## 15. Technical Debt and Known Limitations (V1)

### Known Limitations
- Single-user only (no concurrent access protection)
- No undo functionality
- Complex quantity formats require manual handling
- No bulk delete or edit operations
- Limited error recovery (failed uploads need re-upload)
- No audit trail (who changed what when)

### Technical Debt
- Excel parser is template-specific (not generic)
- No caching layer (re-queries database on each page load)
- No pagination on notes list (will slow down with 1000+ notes)
- File storage is naive (no cleanup of old files)
- No data export functionality
- Hardcoded file size limits

### To Be Addressed in V2
- Add pagination and filtering
- Implement audit logging
- Add data export (Excel, CSV)
- Improve error recovery
- Add file cleanup utilities
- Implement caching where appropriate

---

## Document Version

- **Version:** 1.0
- **Date:** October 14, 2025
- **Status:** V1 In Progress
- **Next Review:** After V1 completion

