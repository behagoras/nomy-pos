import * as XLSX from 'xlsx'
import {
  ghellerRowSchema,
  type ValidationError,
  type ParseResult,
  zodErrorToValidationError,
  type GhellerRow,
} from '../validations/note-schema'
import { parseQuantity, isEmptyRow, findHeaderRowIndex } from './parser-utils'

// Enable logging via environment variable
const DEBUG = process.env.DEBUG_PARSER === 'true'

function log(...args: unknown[]) {
  if (DEBUG) {
    console.log('[PARSER]', ...args)
  }
}

/**
 * Parse a single sheet from Gheller pedido Excel
 * Column mapping:
 * - Column 0: N° Bol (numeroDeBolsa)
 * - Column 1: CANT. (quantity)
 * - Column 2: CLAVE (codeGheller)
 * - Column 3: DESCRIPCION (description)
 * - Column 4: CÓDIGO (codeNomy)
 */
function parseSheet(
  sheet: XLSX.WorkSheet
): ParseResult {
  const validRows: GhellerRow[] = []
  const errors: ValidationError[] = []

  log('parseSheet: Starting sheet parse')

  // Convert sheet to array of arrays
  const data: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: false, // Get formatted strings
  })

  log(`parseSheet: Total rows in sheet: ${data.length}`)

  // Find the header row by looking for "CLAVE" column
  const headerRowIndex = findHeaderRowIndex(data)
  log(`parseSheet: Header row index: ${headerRowIndex}`)

  // If no header found, try starting from row 3 as fallback
  const startRow = headerRowIndex >= 0 ? headerRowIndex + 1 : 3
  log(`parseSheet: Starting data parse from row ${startRow}`)

  // Start parsing from row after header
  for (let i = startRow; i < data.length; i++) {
    const row = data[i]
    const rowNumber = i + 1 // 1-indexed for user display

    // Skip empty rows
    if (isEmptyRow(row)) {
      continue
    }

    // Extract fields from columns
    const rawData = {
      rowNumber,
      numeroDeBolsa: String(row[0] || '').trim(),
      quantity: parseQuantity(row[1]),
      codeGheller: String(row[2] || '').trim(),
      description: String(row[3] || '').trim(),
      codeNomy: String(row[4] || '').trim() || undefined,
    }

    // Skip if no code (likely a note or empty line)
    if (!rawData.codeGheller) {
      // If CLAVE is missing but description exists, it might be a note line
      // Skip silently unless it looks like it should have data
      if (rawData.description && rawData.quantity) {
        errors.push({
          rowNumber,
          field: 'codeGheller',
          message: `Missing CLAVE code for: "${rawData.description.substring(0, 50)}"`,
        })
      }
      continue
    }

    // Skip if quantity couldn't be parsed
    if (rawData.quantity === null) {
      errors.push({
        rowNumber,
        field: 'quantity',
        message: `Could not parse quantity from: "${row[1]}"`,
      })
      continue
    }

    // Validate with Zod
    const validation = ghellerRowSchema.safeParse(rawData)

    if (validation.success) {
      validRows.push(validation.data)
      log(`parseSheet: Valid row ${rowNumber}: ${validation.data.codeGheller}`)
    } else {
      errors.push(...zodErrorToValidationError(rowNumber, validation.error))
      log(`parseSheet: Validation error row ${rowNumber}:`, validation.error.errors[0]?.message)
    }
  }

  log(`parseSheet: Completed - ${validRows.length} valid rows, ${errors.length} errors`)
  return { validRows, errors }
}

/**
 * Parse Gheller pedido Excel file
 * Supports multi-sheet files (NOTA 1, NOTA 2, HOJA 1, etc.)
 * 
 * @param filePath - Path to Excel file
 * @returns Object with validRows and errors arrays
 */
export function parseGhellerPedido(filePath: string): ParseResult {
  const startTime = Date.now()
  log('parseGhellerPedido: Starting parse of file:', filePath)
  
  try {
    log('parseGhellerPedido: Reading workbook...')
    const workbook = XLSX.readFile(filePath)
    log(`parseGhellerPedido: Workbook loaded with ${workbook.SheetNames.length} sheets:`, workbook.SheetNames)
    
    const allValidRows: GhellerRow[] = []
    const allErrors: ValidationError[] = []
    let totalRowsProcessed = 0

    // Process each sheet
    for (const sheetName of workbook.SheetNames) {
      log(`parseGhellerPedido: Processing sheet "${sheetName}"`)
      const sheet = workbook.Sheets[sheetName]
      const result = parseSheet(sheet)
      
      allValidRows.push(...result.validRows)
      allErrors.push(...result.errors)
      totalRowsProcessed += result.validRows.length + result.errors.length
      log(`parseGhellerPedido: Sheet "${sheetName}" complete - ${result.validRows.length} valid, ${result.errors.length} errors`)
    }

    const parseTime = Date.now() - startTime
    log(`parseGhellerPedido: FINAL RESULT - ${allValidRows.length} total valid rows, ${allErrors.length} total errors in ${parseTime}ms`)
    
    return {
      validRows: allValidRows,
      errors: allErrors,
      metadata: {
        totalSheets: workbook.SheetNames.length,
        totalRowsProcessed,
        fileName: filePath.split('/').pop(),
        parseTime,
      },
    }
  } catch (error) {
    // File read error
    log('parseGhellerPedido: ERROR reading file:', error)
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 0,
          message: `Failed to read Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      ],
      metadata: {
        totalSheets: 0,
        totalRowsProcessed: 0,
        fileName: filePath.split('/').pop(),
        parseTime: Date.now() - startTime,
      },
    }
  }
}

/**
 * Parse Excel file from buffer (useful for API routes)
 */
export function parseGhellerPedidoFromBuffer(buffer: Buffer, fileName = 'unknown.xlsx'): ParseResult {
  const startTime = Date.now()
  log('parseGhellerPedidoFromBuffer: Starting parse from buffer')
  
  try {
    const workbook = XLSX.read(buffer, { type: 'buffer' })
    log(`parseGhellerPedidoFromBuffer: Workbook loaded with ${workbook.SheetNames.length} sheets`)
    
    const allValidRows: GhellerRow[] = []
    const allErrors: ValidationError[] = []
    let totalRowsProcessed = 0

    // Process each sheet
    for (const sheetName of workbook.SheetNames) {
      log(`parseGhellerPedidoFromBuffer: Processing sheet "${sheetName}"`)
      const sheet = workbook.Sheets[sheetName]
      const result = parseSheet(sheet)
      
      allValidRows.push(...result.validRows)
      allErrors.push(...result.errors)
      totalRowsProcessed += result.validRows.length + result.errors.length
    }

    const parseTime = Date.now() - startTime
    log(`parseGhellerPedidoFromBuffer: FINAL RESULT - ${allValidRows.length} valid, ${allErrors.length} errors in ${parseTime}ms`)

    return {
      validRows: allValidRows,
      errors: allErrors,
      metadata: {
        totalSheets: workbook.SheetNames.length,
        totalRowsProcessed,
        fileName,
        parseTime,
      },
    }
  } catch (error) {
    // File read error
    log('parseGhellerPedidoFromBuffer: ERROR:', error)
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 0,
          message: `Failed to parse Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      ],
      metadata: {
        totalSheets: 0,
        totalRowsProcessed: 0,
        fileName,
        parseTime: Date.now() - startTime,
      },
    }
  }
}

