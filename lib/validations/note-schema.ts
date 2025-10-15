import { z } from 'zod'

/**
 * Schema for validating a single row from Gheller pedido Excel
 */
export const ghellerRowSchema = z.object({
  rowNumber: z.number(),
  numeroDeBolsa: z.string().optional(),
  quantity: z.number().positive('Quantity must be greater than 0'),
  codeGheller: z
    .string()
    .min(1, 'Code Gheller (CLAVE) is required')
    .transform((s) => s.trim().toUpperCase()),
  description: z.string().default(''),
  codeNomy: z
    .string()
    .optional()
    .transform((s) => (s ? s.trim() : undefined)),
})

export type GhellerRow = z.infer<typeof ghellerRowSchema>

/**
 * Schema for note metadata during upload
 */
export const noteUploadSchema = z.object({
  noteType: z.enum(['pedido', 'nota']).default('pedido'),
  fileName: z.string().min(1),
  createdBy: z.string().optional(),
})

export type NoteUpload = z.infer<typeof noteUploadSchema>

/**
 * Validation error structure
 */
export interface ValidationError {
  rowNumber: number
  field?: string
  message: string
}

/**
 * Parse result structure with enhanced metadata
 */
export interface ParseResult {
  validRows: GhellerRow[]
  errors: ValidationError[]
  metadata: {
    totalSheets: number
    totalRowsProcessed: number
    fileName?: string
    parseTime?: number
  }
}

/**
 * Helper to convert Zod errors to ValidationError format
 */
export function zodErrorToValidationError(
  rowNumber: number,
  error: z.ZodError<unknown>
): ValidationError[] {
  return error.issues.map((err) => ({
    rowNumber,
    field: err.path.join('.'),
    message: err.message,
  }))
}

