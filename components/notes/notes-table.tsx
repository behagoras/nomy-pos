'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Trash2, Eye, Download } from 'lucide-react'

interface Note {
  id: string
  fileName: string | null
  noteType: string
  status: string
  createdAt: Date
  totalLines: number
  acceptedLines: number
  blockedLines: number
}

interface NotesTableProps {
  notes: Note[]
}

export function NotesTable({ notes }: NotesTableProps) {
  const router = useRouter()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null)
  const [deleting, setDeleting] = useState(false)

  const handleRowClick = (noteId: string) => {
    router.push(`/notes/${noteId}`)
  }

  const handleDeleteClick = (e: React.MouseEvent, note: Note) => {
    e.stopPropagation() // Prevent row click
    setNoteToDelete(note)
    setDeleteDialogOpen(true)
  }

  const handleViewClick = (e: React.MouseEvent, noteId: string) => {
    e.stopPropagation() // Prevent row click
    router.push(`/notes/${noteId}`)
  }

  const handleDownloadClick = (e: React.MouseEvent, noteId: string, hasFile: boolean) => {
    e.stopPropagation() // Prevent row click
    if (!hasFile) return
    window.location.href = `/api/notes/${noteId}/download`
  }

  const handleDelete = async () => {
    if (!noteToDelete) return

    setDeleting(true)
    try {
      const response = await fetch(`/api/notes/${noteToDelete.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete note')
      }

      // Refresh the page to show updated list
      router.refresh()
      setDeleteDialogOpen(false)
      setNoteToDelete(null)
    } catch (error) {
      console.error('Error deleting note:', error)
      alert('Failed to delete note. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>File Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total Lines</TableHead>
              <TableHead className="text-right">Accepted</TableHead>
              <TableHead className="text-right">Blocked</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="w-40">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {notes.map((note) => (
              <TableRow
                key={note.id}
                className="cursor-pointer hover:bg-gray-50"
                onClick={() => handleRowClick(note.id)}
              >
                <TableCell className="font-mono text-sm max-w-xs truncate">
                  {note.fileName}
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {note.noteType}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    {note.status}
                  </span>
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {note.totalLines}
                </TableCell>
                <TableCell className="text-right text-green-600 font-semibold">
                  {note.acceptedLines}
                </TableCell>
                <TableCell className="text-right text-orange-600 font-semibold">
                  {note.blockedLines}
                </TableCell>
                <TableCell className="text-sm text-gray-600">
                  {new Date(note.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => handleViewClick(e, note.id)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => handleDownloadClick(e, note.id, Boolean(note.fileName))}
                      disabled={!note.fileName}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => handleDeleteClick(e, note)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Order Note</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this note?
              <br />
              <span className="font-mono text-sm font-semibold">
                {noteToDelete?.fileName}
              </span>
              <br />
              <br />
              This will delete:
              <ul className="list-disc list-inside mt-2">
                <li>{noteToDelete?.totalLines} order lines</li>
                <li>{noteToDelete?.acceptedLines} pending items</li>
                <li>All associated watchlist entries</li>
              </ul>
              <br />
              <span className="text-red-600 font-semibold">
                This action cannot be undone.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

