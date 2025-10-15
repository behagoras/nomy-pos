/**
 * Formatting utilities for CLI output
 */

import type { ParseResult } from '../validations/note-schema'

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
}

type ColorName = keyof typeof colors

function log(message: string, color: ColorName = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function separator(char = '=', length = 70, color: ColorName = 'blue') {
  log(char.repeat(length), color)
}

interface FormatOptions {
  verbose?: boolean
  showAllRows?: boolean
  showAllErrors?: boolean
  showStats?: boolean
}

export function formatParseResult(result: ParseResult, options: FormatOptions = {}) {
  const { verbose, showAllRows, showAllErrors, showStats } = options

  log('\n🔍 Parse Results', 'bright')
  separator()
  
  // Status
  log(`✅ Valid rows: ${result.validRows.length}`, 'green')
  log(`⚠️  Errors: ${result.errors.length}`, 'yellow')

  // Metadata
  if (result.metadata) {
    log('\n📦 File Metadata:', 'cyan')
    separator('-', 70, 'dim')
    log(`   File: ${result.metadata.fileName}`, 'white')
    log(`   Total sheets: ${result.metadata.totalSheets}`, 'white')
    log(`   Rows processed: ${result.metadata.totalRowsProcessed}`, 'white')
    if (result.metadata.parseTime) {
      log(`   Parse time: ${result.metadata.parseTime}ms`, 'white')
    }
  }

  // Valid rows
  if (result.validRows.length > 0) {
    const rowsToShow = showAllRows ? result.validRows : result.validRows.slice(0, 20)
    log(`\n✨ Valid rows (showing ${rowsToShow.length} of ${result.validRows.length}):`, 'green')
    
    rowsToShow.forEach((row, i) => {
      const desc = row.description?.substring(0, 50) || 'No description'
      log(`   ${i + 1}. Row ${row.rowNumber}: ${row.codeGheller} - ${desc} (qty: ${row.quantity})`, 'cyan')
    })

    if (!showAllRows && result.validRows.length > 20) {
      log(`   ... and ${result.validRows.length - 20} more rows`, 'dim')
      log(`   (use --show-all-rows to see all)`, 'dim')
    }
  }

  // Errors
  if (result.errors.length > 0) {
    const errorsToShow = showAllErrors ? result.errors : result.errors.slice(0, 30)
    log(`\n⚠️  Validation errors (showing ${errorsToShow.length} of ${result.errors.length}):`, 'yellow')
    
    errorsToShow.forEach((err, i) => {
      const fieldInfo = err.field ? ` [${err.field}]` : ''
      log(`   ${i + 1}. Row ${err.rowNumber}${fieldInfo}: ${err.message}`, 'red')
    })

    if (!showAllErrors && result.errors.length > 30) {
      log(`   ... and ${result.errors.length - 30} more errors`, 'dim')
      log(`   (use --show-all-errors to see all)`, 'dim')
    }
  }

  // Statistics
  if (showStats && result.validRows.length > 0) {
    log('\n📊 Statistics:', 'cyan')
    separator('-', 70, 'dim')
    
    const uniqueProducts = new Set(result.validRows.map(r => r.codeGheller)).size
    const totalQuantity = result.validRows.reduce((sum, r) => sum + r.quantity, 0)
    const avgQuantity = (totalQuantity / result.validRows.length).toFixed(1)
    const quantities = result.validRows.map(r => r.quantity)
    const minQuantity = Math.min(...quantities)
    const maxQuantity = Math.max(...quantities)

    log(`   Unique products: ${uniqueProducts}`, 'white')
    log(`   Total line items: ${result.validRows.length}`, 'white')
    log(`   Total quantity: ${totalQuantity.toLocaleString()}`, 'white')
    log(`   Average quantity per line: ${avgQuantity}`, 'white')
    log(`   Min quantity: ${minQuantity}`, 'white')
    log(`   Max quantity: ${maxQuantity}`, 'white')

    // Products appearing multiple times
    const productCounts = result.validRows.reduce((acc, row) => {
      acc[row.codeGheller] = (acc[row.codeGheller] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const duplicates = Object.entries(productCounts).filter(([_, count]) => count > 1)
    if (duplicates.length > 0) {
      log('\n   Products appearing multiple times:', 'dim')
      duplicates.forEach(([code, count]) => {
        log(`      ${code}: ${count} times`, 'dim')
      })
    }
  }

  separator()
  
  // Final status
  if (result.validRows.length > 0) {
    log('✅ Parser test PASSED', 'green')
    log(`   Found ${result.validRows.length} valid rows - this WILL work in the app`, 'green')
  } else {
    log('❌ Parser test FAILED', 'red')
    log('   No valid rows found - the app will reject this file', 'yellow')
  }
}

export function formatAsJson(result: ParseResult) {
  const output = {
    success: result.validRows.length > 0,
    metadata: result.metadata,
    results: {
      valid_rows: result.validRows.length,
      errors: result.errors.length,
    },
    valid_rows: result.validRows.map(row => ({
      row_number: row.rowNumber,
      code_gheller: row.codeGheller,
      description: row.description,
      quantity: row.quantity,
      numero_de_bolsa: row.numeroDeBolsa,
      code_nomy: row.codeNomy,
    })),
    errors: result.errors,
  }
  
  console.log(JSON.stringify(output, null, 2))
}

