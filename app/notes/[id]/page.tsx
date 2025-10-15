import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LineTable, type LineData } from '@/components/notes/line-table'
import { SummaryCard } from '@/components/notes/summary-card'
import { NoteActions } from '@/components/notes/note-actions'

export const dynamic = 'force-dynamic'

async function getNote(id: string) {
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

  if (!note) return null

  // Get blocked items for this note
  const blockedItems = await prisma.watchlistItem.findMany({
    where: { attemptedNote: note.fileName || '' },
    include: { product: true },
  })

  return { note, blockedItems }
}

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const data = await getNote(id)

  if (!data) {
    notFound()
  }

  const { note, blockedItems } = data

  // Separate accepted and blocked lines
  const acceptedLines: LineData[] = note.lines
    .filter((line) => line.pendingItem)
    .map((line) => ({
      numeroDeBolsa: line.numeroDeBolsa || undefined,
      codeGheller: line.codeGheller,
      codeNomy: line.codeNomy || undefined,
      description: line.description || '',
      quantity: line.quantity,
      pendingQty: line.pendingItem?.remainingQty,
    }))

  const blockedLines: LineData[] = blockedItems.map((item) => ({
    codeGheller: item.product.codeGheller,
    codeNomy: item.product.codeNomy || undefined,
    description: item.product.description,
    quantity: 0, // We don't have the attempted quantity in WatchlistItem
    reason: item.reason,
    originalNote: '', // Already shown in reason
  }))

  const totalLines = note.lines.length
  const acceptedCount = acceptedLines.length
  const blockedCount = blockedLines.length

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <NoteActions
            noteId={note.id}
            fileName={note.fileName}
            totalLines={totalLines}
            acceptedLines={acceptedCount}
          />
        </div>
        <h1 className="text-3xl font-bold mb-2">Note Detail</h1>
        <p className="text-gray-600 font-mono text-sm">{note.fileName}</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <SummaryCard title="Total Lines" value={totalLines} />
        <SummaryCard
          title="Accepted"
          value={acceptedCount}
          variant="success"
        />
        <SummaryCard
          title="Blocked"
          value={blockedCount}
          variant={blockedCount > 0 ? 'warning' : 'default'}
        />
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
              {note.status}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Note Info */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Note Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Note Type</p>
            <p className="font-semibold">{note.noteType}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Created</p>
            <p className="font-semibold">
              {new Date(note.createdAt).toLocaleString()}
            </p>
          </div>
          {note.fileUploadedAt && (
            <div>
              <p className="text-sm text-gray-600">Uploaded</p>
              <p className="font-semibold">
                {new Date(note.fileUploadedAt).toLocaleString()}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Accepted Lines */}
      {acceptedLines.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-green-700">
              ✓ Accepted Lines ({acceptedCount})
            </CardTitle>
            <CardDescription>
              Lines successfully imported with pending items created
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LineTable
              lines={acceptedLines}
              variant="detail"
              emptyMessage="No accepted lines"
            />
          </CardContent>
        </Card>
      )}

      {/* Blocked Lines */}
      {blockedLines.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-yellow-700">
              ⚠ Blocked Lines ({blockedCount})
            </CardTitle>
            <CardDescription>
              Lines blocked due to existing pending items for these products
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {blockedItems.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-semibold font-mono text-sm mb-1">
                        {item.product.codeGheller}
                        {item.product.codeNomy && (
                          <span className="text-gray-500 ml-2">
                            ({item.product.codeNomy})
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-gray-700 mb-2">
                        {item.product.description}
                      </p>
                      <p className="text-xs text-yellow-700">{item.reason}</p>
                    </div>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        item.status === 'open'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <Link href="/notes">
          <Button variant="outline">Back to Notes List</Button>
        </Link>
        <Link href="/notes/upload">
          <Button>Upload Another Note</Button>
        </Link>
      </div>
    </div>
  )
}

