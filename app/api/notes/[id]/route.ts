import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { unlink } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

export async function GET(
  request: NextRequest,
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
        },
      },
    })

    if (!note) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(note)
  } catch (error) {
    console.error('Error fetching note:', error)
    return NextResponse.json(
      { error: 'Failed to fetch note' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Find the note first
    const note = await prisma.orderNote.findUnique({
      where: { id },
      include: {
        lines: true,
      },
    })

    if (!note) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 }
      )
    }

    // Delete in transaction to maintain data integrity
    await prisma.$transaction(async (tx) => {
      // Delete pending items for this note's lines
      await tx.pendingItem.deleteMany({
        where: {
          orderLineId: {
            in: note.lines.map((line) => line.id),
          },
        },
      })

      // Delete watchlist items related to this note
      if (note.fileName) {
        await tx.watchlistItem.deleteMany({
          where: {
            attemptedNote: note.fileName,
          },
        })
      }

      // Delete order lines
      await tx.orderLine.deleteMany({
        where: { orderNoteId: id },
      })

      // Delete the note itself
      await tx.orderNote.delete({
        where: { id },
      })
    })

    // Try to delete the physical file (don't fail if file doesn't exist)
    if (note.fileName) {
      const filePath = join(process.cwd(), 'data', 'uploads', 'notes', note.fileName)
      if (existsSync(filePath)) {
        try {
          await unlink(filePath)
          console.log(`[DELETE] Deleted file: ${filePath}`)
        } catch (fileError) {
          console.error(`[DELETE] Failed to delete file: ${filePath}`, fileError)
          // Continue anyway, database records are already deleted
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Note deleted successfully',
      deletedId: id,
    })
  } catch (error) {
    console.error('Error deleting note:', error)
    return NextResponse.json(
      {
        error: 'Failed to delete note',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

