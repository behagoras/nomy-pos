'use client'

import { ColumnDef } from '@tanstack/react-table'
import { Button } from '@/components/ui/button'
import { ArrowUpDown } from 'lucide-react'

// Type for parsed valid rows from API
export type ParsedRow = {
  rowNumber: number
  numeroDeBolsa?: string
  codeGheller: string
  description?: string
  codeNomy?: string
  quantity: number
}

// Type for accepted lines (after processing)
export type AcceptedLine = ParsedRow & {
  productId?: string
}

// Type for blocked lines
export type BlockedLine = ParsedRow & {
  productId?: string
  reason: string
  originalNote: string
}

// Type for validation errors
export type ValidationError = {
  rowNumber: number
  field?: string
  message: string
}

// Columns for parsed/valid rows
export const parsedRowColumns: ColumnDef<ParsedRow>[] = [
  {
    accessorKey: 'rowNumber',
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        className="h-8 px-2"
      >
        Row
        <ArrowUpDown className="ml-2 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => <div className="font-mono text-xs">{row.getValue('rowNumber')}</div>,
  },
  {
    accessorKey: 'numeroDeBolsa',
    header: 'Bag #',
    cell: ({ row }) => <div className="text-xs">{row.getValue('numeroDeBolsa') || '-'}</div>,
  },
  {
    accessorKey: 'codeGheller',
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        className="h-8 px-2"
      >
        Code (Gheller)
        <ArrowUpDown className="ml-2 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="font-mono font-semibold text-sm">{row.getValue('codeGheller')}</div>
    ),
  },
  {
    accessorKey: 'description',
    header: 'Description',
    cell: ({ row }) => (
      <div className="max-w-md truncate text-sm">{row.getValue('description') || '-'}</div>
    ),
  },
  {
    accessorKey: 'codeNomy',
    header: 'Code (Nomy)',
    cell: ({ row }) => (
      <div className="font-mono text-xs">{row.getValue('codeNomy') || '-'}</div>
    ),
  },
  {
    accessorKey: 'quantity',
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        className="h-8 px-2"
      >
        Qty
        <ArrowUpDown className="ml-2 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-right font-semibold">{row.getValue('quantity')}</div>
    ),
  },
]

// Columns for blocked lines
export const blockedLineColumns: ColumnDef<BlockedLine>[] = [
  ...parsedRowColumns.slice(0, 4), // Row, Bag, Code, Description
  {
    accessorKey: 'quantity',
    header: 'Qty',
    cell: ({ row }) => (
      <div className="text-right font-semibold">{row.getValue('quantity')}</div>
    ),
  },
  {
    accessorKey: 'reason',
    header: 'Block Reason',
    cell: ({ row }) => (
      <div className="text-xs text-orange-700 max-w-xs truncate">
        {row.getValue('reason')}
      </div>
    ),
  },
]

// Columns for validation errors
export const errorColumns: ColumnDef<ValidationError>[] = [
  {
    accessorKey: 'rowNumber',
    header: 'Row',
    cell: ({ row }) => <div className="font-mono text-xs">{row.getValue('rowNumber')}</div>,
  },
  {
    accessorKey: 'field',
    header: 'Field',
    cell: ({ row }) => (
      <div className="font-mono text-xs text-red-600">
        {row.getValue('field') || '-'}
      </div>
    ),
  },
  {
    accessorKey: 'message',
    header: 'Error Message',
    cell: ({ row }) => (
      <div className="text-sm text-red-700">{row.getValue('message')}</div>
    ),
  },
]

