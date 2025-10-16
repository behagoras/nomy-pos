# Inventory & Order Control MVP

A Next.js application for managing Gheller pedidos (orders), detecting duplicates, and tracking pending items locally using SQLite.

## 🎯 Project Goals

- Upload and parse Gheller pedido Excel files
- Detect duplicate orders based on pending items
- Track order lines and pending quantities
- Provide simple reporting (V2)
- Run entirely locally with no cloud dependencies

## 🏗️ Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Database:** SQLite via Prisma ORM
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Components:** ShadCN UI
- **Excel Parsing:** xlsx
- **Validation:** Zod

## 📋 Features (V1)

### ✅ Implemented

- **Upload Workflow**
  - Drag & drop Excel file upload (.xlsx, .xls)
  - Multi-sheet parsing support
  - Zod validation with detailed error messages
  - Product upsert by code (codeGheller)
  
- **Duplicate Detection**
  - Automatic detection of products with pending quantities
  - Watchlist tracking for blocked order attempts
  - Clear reason display with original note reference
  
- **Notes Management**
  - List all uploaded notes
  - View note details with accepted/blocked sections
  - Summary statistics (total, accepted, blocked, errors)
  
- **Dashboard**
  - System statistics overview
  - Recent notes list
  - Quick action buttons

### 🚧 Planned (V2)

- Receiving workflow with partial quantities
- Pending aging reports (0-7d, 8-14d, 15-30d, 30+d)
- Per-note progress charts
- Sales data import and top products view

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- pnpm package manager (`npm install -g pnpm`)

### Installation

1. **Clone the repository**
   ```bash
   cd /path/to/nomy-database
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Generate Prisma Client**
   ```bash
   pnpm prisma generate
   ```

4. **Run database migrations**
   ```bash
   pnpm prisma migrate dev
   ```

5. **Start the development server**
   ```bash
   pnpm dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
├── app/
│   ├── api/
│   │   └── notes/upload/route.ts    # Upload endpoint
│   ├── notes/
│   │   ├── page.tsx                 # Notes list
│   │   ├── upload/page.tsx          # Upload UI
│   │   └── [id]/page.tsx            # Note detail
│   ├── layout.tsx                   # Root layout with sidebar
│   └── page.tsx                     # Dashboard
├── components/
│   ├── upload/
│   │   └── file-dropzone.tsx       # File upload component
│   └── notes/
│       ├── line-table.tsx           # Reusable table
│       └── summary-card.tsx         # Stats card
├── lib/
│   ├── db.ts                        # Prisma client
│   ├── excel/parser.ts              # Excel parsing logic
│   ├── validations/note-schema.ts   # Zod schemas
│   └── services/
│       ├── product-service.ts       # Product operations
│       └── pending-service.ts       # Pending/watchlist ops
├── docs/
│   ├── SCOPE.md                     # Project scope
│   └── PLAN.md                      # Implementation plan
├── data/
│   ├── uploads/notes/               # Uploaded Excel files
│   └── photos/                      # Product photos (V2)
└── prisma/
    ├── schema.prisma                # Database schema
    └── data/app.db                  # SQLite database
```

## 📊 Database Schema

### Key Models

- **Product**: Unique products by `codeGheller`
- **OrderNote**: Uploaded pedidos
- **OrderLine**: Individual line items in notes
- **PendingItem**: Tracks pending quantities (1:1 with OrderLine)
- **WatchlistItem**: Tracks blocked duplicate attempts
- **ReceivedItem**: Tracks received quantities (V2)

### Relationships

```
OrderNote (1) ──> (N) OrderLine
OrderLine (1) ──> (1) PendingItem
OrderLine (N) ──> (1) Product
Product (1) ──> (N) PendingItem
Product (1) ──> (N) WatchlistItem
```

## 🔧 Usage

### Uploading a Note

1. Navigate to **Upload Note** in the sidebar
2. Drag & drop or click to select a Gheller pedido Excel file
3. Click **Upload & Process**
4. Review the summary:
   - **Accepted**: Lines successfully imported with pending items created
   - **Blocked**: Lines blocked due to existing pending quantities
   - **Errors**: Validation errors with row numbers
5. Click **View Note Detail** to see full breakdown

### Viewing Notes

1. Navigate to **Notes List** in the sidebar
2. Click on any note to view details
3. See accepted lines with pending quantities
4. See blocked lines with duplicate reasons

### Dashboard

- View system statistics
- Access recent notes
- Quick actions for common tasks

## 📝 Excel File Format

Gheller pedidos should follow this format:

**Sheet Structure:**
- Row 0: Header (NOMBRE, PEDIDO, FECHA)
- Row 1: Optional (blank or address)
- Row 2: Column headers
- Row 3+: Data rows

**Columns:**
- Column 0: N° Bol (bag number, optional)
- Column 1: CANT. (quantity, required)
- Column 2: CLAVE (code Gheller, required)
- Column 3: DESCRIPCION (description)
- Column 4: CÓDIGO (code Nomy, optional)

**Multi-Sheet Support:** Files can have multiple sheets (NOTA 1, NOTA 2, HOJA 1, etc.)

## 🧪 Testing

### CLI Tool (Standalone Parser)

Test the Excel parser without running the full app:

```bash
# Basic usage - test if file will parse
pnpm standalone ./path/to/file.xlsx

# JSON output - for scripts or automation
pnpm standalone ./path/to/file.xlsx --json

# Show detailed statistics
pnpm standalone ./path/to/file.xlsx --stats

# Show all rows and errors (default shows first 20/30)
pnpm standalone ./path/to/file.xlsx --show-all-rows --show-all-errors

# Enable debug logging from parser
pnpm standalone ./path/to/file.xlsx --verbose
```

**Exit codes:**
- `0`: Success (valid rows found)
- `1`: Failure (no valid rows or file not found)

### Manual Testing

1. **Upload test file**
   ```bash
   # Use any Gheller pedido from assets/2025/PEDIDOS GHELLER/
   ```

2. **Test duplicate detection**
   - Upload same file twice
   - Second upload should show blocked lines

3. **Test multi-sheet**
   - Upload PEDIDO 2 (has NOTA 1 and NOTA 2 sheets)
   - Verify both sheets are parsed

### Sample Files

Test files are available in:
```
assets/2025/PEDIDOS GHELLER/
├── Pedido Gheller 1. 20 Febrero 2025/
├── Pedido Gheller 2, 23 Abril 2025/
├── Pedido Gheller 3. 02 Junio 2025/
└── Pedido Gheller 4/
```

## 🐛 Troubleshooting

### Issue: "File upload failed"
- **Solution**: Check file size (max 10MB) and format (.xlsx, .xls only)

### Issue: "All rows show validation errors"
- **Solution**: Verify Excel format matches expected structure (see Excel File Format section)

### Issue: "Database locked error"
- **Solution**: Restart dev server, only one process should access SQLite at a time

### Issue: "Prisma Client error"
- **Solution**: Run `pnpm prisma generate` to regenerate the client

## 💾 Backup

### Database Backup
```bash
# Backup SQLite database
cp prisma/data/app.db prisma/data/app.db.backup-$(date +%Y%m%d)
```

### Uploads Backup
```bash
# Backup uploaded files
cp -r data/uploads data/uploads.backup-$(date +%Y%m%d)
```

## 🔐 Security

- **Local only**: No authentication required (runs on localhost)
- **No cloud**: All data stored locally
- **File validation**: Only .xlsx and .xls files accepted
- **Size limits**: 10MB max file size

## 📈 Roadmap

### V1.1 (Current)
- ✅ Upload workflow
- ✅ Duplicate detection
- ✅ Notes management
- ✅ Dashboard

### V2.0 (Planned)
- [ ] Receiving workflow
- [ ] Pending aging reports
- [ ] Per-note progress charts
- [ ] Sales data import
- [ ] Product photos

### V3.0 (Future)
- [ ] Client notes (notas) support
- [ ] Advanced analytics
- [ ] Barcode scanning
- [ ] Email ingestion

## 🤝 Contributing

This is an internal MVP project. For questions or improvements, contact the development team.

## 📄 License

Proprietary - Internal Use Only

## 📞 Support

For issues or questions:
1. Check the [SCOPE.md](./docs/SCOPE.md) document
2. Review the [PLAN.md](./docs/PLAN.md) implementation plan
3. Contact the development team

---

**Version:** 1.0  
**Last Updated:** October 14, 2025  
**Status:** V1 Complete, V2 In Planning
# nomy-pos
