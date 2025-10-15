import Link from 'next/link'
import { prisma } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const dynamic = 'force-dynamic'

async function getDashboardStats() {
  const [totalNotes, totalProducts, totalPending, totalWatchlist] = await Promise.all([
    prisma.orderNote.count(),
    prisma.product.count(),
    prisma.pendingItem.count(),
    prisma.watchlistItem.count({ where: { status: 'open' } }),
  ])

  // Get recent notes
  const recentNotes = await prisma.orderNote.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      fileName: true,
      createdAt: true,
      noteType: true,
      _count: {
        select: { lines: true },
      },
    },
  })

  return {
    totalNotes,
    totalProducts,
    totalPending,
    totalWatchlist,
    recentNotes,
  }
}

export default async function HomePage() {
  const stats = await getDashboardStats()

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-gray-600">
          Welcome to the Inventory & Order Control System
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {stats.totalNotes}
            </div>
            <p className="text-xs text-gray-500 mt-1">Uploaded pedidos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">
              {stats.totalProducts}
            </div>
            <p className="text-xs text-gray-500 mt-1">Unique products</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Pending Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600">
              {stats.totalPending}
            </div>
            <p className="text-xs text-gray-500 mt-1">Awaiting receipt</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Open Watchlist
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">
              {stats.totalWatchlist}
            </div>
            <p className="text-xs text-gray-500 mt-1">Blocked duplicates</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and workflows</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/notes/upload">
              <Button className="w-full h-24 text-lg" variant="default">
                <div className="flex flex-col items-center gap-2">
                  <span className="text-2xl">📤</span>
                  Upload New Note
                </div>
              </Button>
            </Link>
            <Link href="/notes">
              <Button className="w-full h-24 text-lg" variant="outline">
                <div className="flex flex-col items-center gap-2">
                  <span className="text-2xl">📋</span>
                  View All Notes
                </div>
              </Button>
            </Link>
            <Button
              className="w-full h-24 text-lg"
              variant="outline"
              disabled
            >
              <div className="flex flex-col items-center gap-2">
                <span className="text-2xl">📊</span>
                Reports (V2)
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Notes */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Notes</CardTitle>
          <CardDescription>
            Last 5 uploaded pedidos
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats.recentNotes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="mb-4">No notes uploaded yet</p>
              <Link href="/notes/upload">
                <Button>Upload Your First Note</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.recentNotes.map((note) => (
                <Link
                  key={note.id}
                  href={`/notes/${note.id}`}
                  className="block"
                >
                  <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-colors">
                    <div className="flex-1">
                      <p className="font-mono text-sm font-medium text-gray-900">
                        {note.fileName}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(note.createdAt).toLocaleString()} •{' '}
                        {note._count.lines} lines
                      </p>
                    </div>
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {note.noteType}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* System Info */}
      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">ℹ️ System Information</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• This is V1 of the Inventory & Order Control MVP</li>
          <li>• Upload Gheller pedidos to track orders and detect duplicates</li>
          <li>• Duplicate detection prevents ordering products with pending quantities</li>
          <li>• V2 will include receiving workflow and reports</li>
        </ul>
      </div>
    </div>
  )
}
