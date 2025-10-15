import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import * as XLSX from 'xlsx'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const note = await prisma.orderNote.findUnique({
      where: { id },
      include: {
        lines: {
          include: {
            product: true,
            pendingItem: true,
          },
          orderBy: { id: 'asc' },
        },
      },
    })

    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    // Build AOA (Array of Arrays) with headers
    const headers = ['N° Bol', 'CANT.', 'CLAVE', 'DESCRIPCION', 'CÓDIGO']
    const rows = note.lines.map((line) => [
      line.numeroDeBolsa ?? '',
      line.quantity,
      line.codeGheller,
      line.description ?? '',
      line.codeNomy ?? note.product?.codeNomy ?? '',
    ])

    const aoa: (string | number)[][] = [headers, ...rows]

    // Create worksheet and workbook
    const ws = XLSX.utils.aoa_to_sheet(aoa)

    // Freeze the first row
    // SheetJS pane freeze (supported by most readers)
    // @ts-expect-error - Non-typed worksheet property supported by SheetJS
    ws['!freeze'] = { ySplit: 1, xSplit: 0, topLeftCell: 'A2', activePane: 'bottomLeft', state: 'frozen' }

    // Set column widths (optional, improves readability)
    // @ts-expect-error - Non-typed worksheet property
    ws['!cols'] = [
      { wch: 8 },  // N° Bol
      { wch: 8 },  // CANT.
      { wch: 12 }, // CLAVE
      { wch: 60 }, // DESCRIPCION
      { wch: 12 }, // CÓDIGO
    ]

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'NOTE')

    // Print titles (repeat first row on each printed page)
    // @ts-expect-error - Workbook Names is non-typed in SheetJS
    wb.Workbook = { Names: [{ Name: '_xlnm.Print_Titles', Sheet: 0, Ref: "'NOTE'!$1:$1" }] }

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

    const downloadName = (note.fileName || 'note-export')
      .replace(/\.(xlsx|xls)$/i, '')
      .concat('-export.xlsx')

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(downloadName)}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('[DOWNLOAD] Error:', error)
    return NextResponse.json(
      { error: 'Failed to generate export' },
      { status: 500 }
    )
  }
}
