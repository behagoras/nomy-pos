'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileDropzone } from '@/components/upload/file-dropzone'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable } from '@/components/tables/data-table'
import { parsedRowColumns, blockedLineColumns, errorColumns, type ParsedRow, type BlockedLine, type ValidationError } from '@/components/tables/columns'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface UploadResult {
  success: boolean
  noteId?: string
  fileName?: string
  summary?: {
    totalRows: number
    accepted: number
    blocked: number
    errors: number
  }
  acceptedLines?: ParsedRow[]
  blockedLines?: BlockedLine[]
  errors?: ValidationError[]
  parseResult?: {
    validRows: ParsedRow[]
    errors: ValidationError[]
    metadata: {
      totalSheets: number
      totalRowsProcessed: number
      fileName: string
      parseTime: number
    }
  }
}

export default function UploadNotePage() {
  const router = useRouter()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showJson, setShowJson] = useState(false)

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    setResult(null)
    setError(null)
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('noteType', 'pedido')

      const response = await fetch('/api/notes/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()
      
      if (!response.ok) {
        setError(data.error || 'Upload failed')
        setResult(data)
      } else {
        setResult(data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleViewNote = () => {
    if (result?.noteId) {
      router.push(`/notes/${result.noteId}`)
    }
  }

  const handleReset = () => {
    setSelectedFile(null)
    setResult(null)
    setError(null)
    setShowJson(false)
  }

  // Get data for tables
  const validRows = result?.parseResult?.validRows || result?.acceptedLines || []
  const blockedRows = result?.blockedLines || []
  const errorRows = result?.parseResult?.errors || result?.errors || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Upload Note</h1>
        <p className="text-gray-600 mt-2">
          Upload a Gheller pedido Excel file (.xlsx or .xls)
        </p>
      </div>

      {/* Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle>Select File</CardTitle>
          <CardDescription>
            Drag and drop or click to select an Excel file
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FileDropzone
            onFileSelect={handleFileSelect}
            accept=".xlsx,.xls"
            maxSize={10 * 1024 * 1024} // 10MB
          />

          {selectedFile && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded">
              <p className="text-sm">
                <span className="font-semibold">Selected:</span> {selectedFile.name}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                Size: {(selectedFile.size / 1024).toFixed(2)} KB
              </p>
              <div className="mt-4 flex gap-2">
                <Button onClick={handleUpload} disabled={uploading}>
                  {uploading ? 'Processing...' : 'Upload & Process'}
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded">
              <p className="text-sm text-red-700 font-semibold">Error</p>
              <p className="text-sm text-red-600 mt-1">{error}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Section */}
      {result && (
        <div className="space-y-6">
          {/* Summary Stats */}
          {(result.summary || result.parseResult) && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Rows</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {result.summary?.totalRows || result.parseResult?.validRows.length || 0}
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-green-600">Accepted</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {result.summary?.accepted || validRows.length}
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-orange-600">Blocked</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">
                    {result.summary?.blocked || blockedRows.length}
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-red-600">Errors</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {result.summary?.errors || errorRows.length}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Data Tables */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Upload Results</CardTitle>
                <CardDescription>
                  {result.parseResult && (
                    <>Parsed {result.parseResult.metadata.totalSheets} sheet(s) in {result.parseResult.metadata.parseTime}ms</>
                  )}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowJson(!showJson)}>
                {showJson ? 'Show Tables' : 'Show JSON'}
              </Button>
            </CardHeader>
            <CardContent>
              {showJson ? (
                <pre className="bg-gray-900 text-green-400 p-4 rounded overflow-x-auto text-xs font-mono max-h-96">
                  {JSON.stringify(result, null, 2)}
                </pre>
              ) : (
                <Tabs defaultValue="valid" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="valid">
                      Valid Rows ({validRows.length})
                    </TabsTrigger>
                    <TabsTrigger value="blocked" disabled={blockedRows.length === 0}>
                      Blocked ({blockedRows.length})
                    </TabsTrigger>
                    <TabsTrigger value="errors" disabled={errorRows.length === 0}>
                      Errors ({errorRows.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="valid" className="mt-4">
                    <DataTable
                      columns={parsedRowColumns}
                      data={validRows}
                      searchKey="codeGheller"
                      searchPlaceholder="Search by code..."
                    />
                  </TabsContent>

                  <TabsContent value="blocked" className="mt-4">
                    <DataTable
                      columns={blockedLineColumns}
                      data={blockedRows}
                      searchKey="codeGheller"
                      searchPlaceholder="Search by code..."
                    />
                  </TabsContent>

                  <TabsContent value="errors" className="mt-4">
                    <DataTable
                      columns={errorColumns}
                      data={errorRows}
                    />
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          {result.noteId && (
            <div className="flex gap-2">
              <Button onClick={handleViewNote}>
                View Note Detail
              </Button>
              <Button variant="outline" onClick={handleReset}>
                Upload Another
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
