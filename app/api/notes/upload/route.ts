import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { prisma } from '@/lib/db'
import { parseGhellerPedidoFromBuffer } from '@/lib/excel/parser'
import { upsertProduct } from '@/lib/services/product-service'
import {
  checkDuplicate,
  createPendingItem,
  createWatchlistItem,
} from '@/lib/services/pending-service'
import type { GhellerRow } from '@/lib/validations/note-schema'

interface AcceptedLine extends GhellerRow {
  productId: string
}

interface BlockedLine extends GhellerRow {
  productId: string
  reason: string
  originalNote: string
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const noteType = (formData.get('noteType') as string) || 'pedido'

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Validate file type
    const fileName = file.name
    const fileExt = fileName.split('.').pop()?.toLowerCase()
    if (!['xlsx', 'xls'].includes(fileExt || '')) {
      return NextResponse.json(
        { error: 'Invalid file type. Only .xlsx and .xls files are allowed.' },
        { status: 400 }
      )
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), 'data', 'uploads', 'notes')
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true })
    }

    // Generate unique filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const uniqueFileName = `${timestamp}-${fileName}`
    const filePath = join(uploadsDir, uniqueFileName)

    // Save file to disk
    const buffer = Buffer.from(await file.arrayBuffer())
    
    // Parse Excel file from buffer BEFORE writing to disk
    console.log('[UPLOAD API] Parsing file from buffer:', fileName)
    const parseResult = parseGhellerPedidoFromBuffer(buffer, fileName)
    console.log('[UPLOAD API] Parse result:', {
      validRows: parseResult.validRows.length,
      errors: parseResult.errors.length,
      metadata: parseResult.metadata
    })

    // Now write file to disk (async, don't block on parsing)
    await writeFile(filePath, buffer)

    // Create FileUpload record
    await prisma.fileUpload.create({
      data: {
        type: 'note',
        fileName: uniqueFileName,
        filePath: `data/uploads/notes/${uniqueFileName}`,
        sizeBytes: buffer.length,
        meta: {
          originalName: fileName,
          noteType,
        },
      },
    })
    if (parseResult.validRows.length === 0) {
      console.error('[UPLOAD API] No valid rows found')
      return NextResponse.json({
        success: false,
        error: 'No valid rows found in file',
        parseResult: {
          validRows: [],
          errors: parseResult.errors,
          metadata: parseResult.metadata,
        },
      }, { status: 400 })
    }

    // Create OrderNote
    const orderNote = await prisma.orderNote.create({
      data: {
        fileName: uniqueFileName,
        noteType,
        status: 'pending',
        fileUploadedAt: new Date(),
      },
    })

    // Process each valid row
    const acceptedLines: AcceptedLine[] = []
    const blockedLines: BlockedLine[] = []

    for (const row of parseResult.validRows) {
      try {
        // Upsert product
        const product = await upsertProduct({
          codeGheller: row.codeGheller,
          description: row.description,
          codeNomy: row.codeNomy || null,
        })

        // Create OrderLine
        const orderLine = await prisma.orderLine.create({
          data: {
            orderNoteId: orderNote.id,
            productId: product.id,
            numeroDeBolsa: row.numeroDeBolsa || null,
            quantity: row.quantity,
            codeGheller: row.codeGheller,
            codeNomy: row.codeNomy || null,
            description: row.description,
          },
        })

        // Check for duplicate (existing pending item)
        const existingPending = await checkDuplicate(product.id)

        if (existingPending) {
          // BLOCKED - Create WatchlistItem
          const originalNote = existingPending.orderLine.orderNote
          const reason = `Duplicate: ${existingPending.remainingQty} items pending from "${originalNote.fileName}" (${new Date(originalNote.createdAt).toLocaleDateString()})`

          await createWatchlistItem({
            productId: product.id,
            attemptedNote: uniqueFileName,
            reason,
          })

          blockedLines.push({
            ...row,
            productId: product.id,
            reason,
            originalNote: originalNote.fileName || 'Unknown',
          })
        } else {
          // ACCEPTED - Create PendingItem
          await createPendingItem({
            orderLineId: orderLine.id,
            productId: product.id,
            remainingQty: row.quantity,
          })

          acceptedLines.push({
            ...row,
            productId: product.id,
          })
        }
      } catch (error) {
        console.error(`Error processing row ${row.rowNumber}:`, error)
        parseResult.errors.push({
          rowNumber: row.rowNumber,
          message: `Failed to process: ${error instanceof Error ? error.message : 'Unknown error'}`,
        })
      }
    }

    // Return summary
    return NextResponse.json({
      success: true,
      noteId: orderNote.id,
      fileName: uniqueFileName,
      summary: {
        totalRows: parseResult.validRows.length,
        accepted: acceptedLines.length,
        blocked: blockedLines.length,
        errors: parseResult.errors.length,
      },
      acceptedLines: acceptedLines.map(line => ({
        rowNumber: line.rowNumber,
        numeroDeBolsa: line.numeroDeBolsa,
        codeGheller: line.codeGheller,
        codeNomy: line.codeNomy,
        description: line.description,
        quantity: line.quantity,
      })),
      blockedLines: blockedLines.map(line => ({
        rowNumber: line.rowNumber,
        codeGheller: line.codeGheller,
        description: line.description,
        quantity: line.quantity,
        reason: line.reason,
        originalNote: line.originalNote,
      })),
      errors: parseResult.errors,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to process upload',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

