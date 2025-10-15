'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Trash2, ArrowLeft, Download } from 'lucide-react'

interface NoteActionsProps {
  noteId: string
  fileName: string | null
  totalLines: number
  acceptedLines: number
}

export function NoteActions({ noteId, fileName, totalLines, acceptedLines }: NoteActionsProps) {
  const router = useRouter()
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete note')
      }

      // Navigate back to notes list
      router.push('/notes')
      router.refresh()
    } catch (error) {
      console.error('Error deleting note:', error)
      alert('Failed to delete note. Please try again.')
      setDeleting(false)
    }
  }

  const handleDownload = () => {
    // Trigger browser download to the API endpoint
    window.location.href = `/api/notes/${noteId}/download`
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push('/notes')}
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Notes
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={handleDownload}
        disabled={!fileName}
      >
        <Download className="h-4 w-4 mr-2" />
        Download File
      </Button>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50">
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Note
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Order Note</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this note?
              <br />
              <span className="font-mono text-sm font-semibold mt-2 block">
                {fileName}
              </span>
              <br />
              This will permanently delete:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>{totalLines} order lines</li>
                <li>{acceptedLines} pending items</li>
                <li>All associated watchlist entries</li>
                <li>The uploaded file</li>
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
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

