import Link from 'next/link'
import { prisma } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NotesTable } from '@/components/notes/notes-table'

export const dynamic = 'force-dynamic'

async function getNotes() {
  const notes = await prisma.orderNote.findMany({
    include: {
      lines: {
        include: {
          pendingItem: true,
        },
      },
      _count: {
        select: { lines: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return notes.map((note) => {
    const acceptedCount = note.lines.filter((line) => line.pendingItem).length
    const totalCount = note.lines.length

    return {
      id: note.id,
      fileName: note.fileName,
      noteType: note.noteType,
      status: note.status,
      createdAt: note.createdAt,
      totalLines: totalCount,
      acceptedLines: acceptedCount,
      blockedLines: totalCount - acceptedCount,
    }
  })
}

export default async function NotesListPage() {
  const notes = await getNotes()

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Order Notes</h1>
          <p className="text-gray-600">View all uploaded Gheller pedidos</p>
        </div>
        <Link href="/notes/upload">
          <Button>Upload New Note</Button>
        </Link>
      </div>

      {notes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-500 mb-4">No notes uploaded yet</p>
            <Link href="/notes/upload">
              <Button>Upload Your First Note</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>All Notes ({notes.length})</CardTitle>
            <CardDescription>
              Click on a row to view details or use action buttons
            </CardDescription>
          </CardHeader>
          <CardContent>
            <NotesTable notes={notes} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}

