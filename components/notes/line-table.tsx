import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export interface LineData {
  rowNumber?: number
  numeroDeBolsa?: string
  codeGheller: string
  codeNomy?: string
  description: string
  quantity: number
  pendingQty?: number
  reason?: string
  originalNote?: string
}

interface LineTableProps {
  lines: LineData[]
  variant: 'accepted' | 'blocked' | 'detail'
  emptyMessage?: string
}

export function LineTable({ lines, variant, emptyMessage }: LineTableProps) {
  if (lines.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        {emptyMessage || 'No lines to display'}
      </div>
    )
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            {variant !== 'detail' && <TableHead className="w-20">Row</TableHead>}
            {variant === 'detail' && <TableHead className="w-24">N° Bolsa</TableHead>}
            <TableHead>Code Gheller</TableHead>
            <TableHead>Code Nomy</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="w-24 text-right">Quantity</TableHead>
            {variant === 'detail' && (
              <TableHead className="w-24 text-right">Pending</TableHead>
            )}
            {variant === 'blocked' && <TableHead>Reason</TableHead>}
            {variant === 'blocked' && <TableHead>Original Note</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((line, index) => (
            <TableRow key={index}>
              {variant !== 'detail' && (
                <TableCell className="font-medium">{line.rowNumber}</TableCell>
              )}
              {variant === 'detail' && (
                <TableCell>{line.numeroDeBolsa || '-'}</TableCell>
              )}
              <TableCell className="font-mono text-sm">
                {line.codeGheller}
              </TableCell>
              <TableCell className="font-mono text-sm text-gray-500">
                {line.codeNomy || '-'}
              </TableCell>
              <TableCell className="max-w-xs truncate" title={line.description}>
                {line.description}
              </TableCell>
              <TableCell className="text-right font-semibold">
                {line.quantity}
              </TableCell>
              {variant === 'detail' && (
                <TableCell className="text-right font-semibold text-yellow-600">
                  {line.pendingQty ?? line.quantity}
                </TableCell>
              )}
              {variant === 'blocked' && (
                <>
                  <TableCell className="text-sm text-yellow-700">
                    {line.reason}
                  </TableCell>
                  <TableCell className="text-sm font-mono">
                    {line.originalNote}
                  </TableCell>
                </>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

