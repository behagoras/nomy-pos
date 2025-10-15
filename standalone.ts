#!/usr/bin/env tsx

/**
 * Standalone CLI to test Excel parser
 * Usage: pnpm standalone <file.xlsx> [options]
 */

// Set debug env before importing parser
if (process.argv.includes('--verbose') || process.argv.includes('-v')) {
  process.env.DEBUG_PARSER = 'true'
}

import { program } from 'commander'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { parseGhellerPedido } from './lib/excel/parser'
import { formatParseResult, formatAsJson } from './lib/cli/format-result'

function main() {
  program
    .name('standalone')
    .description('Test Gheller Pedido Excel parser')
    .version('1.0.0')
    .argument('<file>', 'Path to Excel file (.xlsx or .xls)')
    .option('-v, --verbose', 'Show detailed parsing logs')
    .option('-j, --json', 'Output results as JSON')
    .option('--show-all-rows', 'Show all valid rows')
    .option('--show-all-errors', 'Show all errors')
    .option('--stats', 'Show detailed statistics')
    .parse()

  const options = program.opts()
  const filePath = program.args[0]
  const resolvedPath = resolve(filePath)

  // Validate file exists
  if (!existsSync(resolvedPath)) {
    console.error(`Error: File not found: ${resolvedPath}`)
    process.exit(1)
  }

  // Parse the file
  const result = parseGhellerPedido(resolvedPath)

  // Output results
  if (options.json) {
    formatAsJson(result)
  } else {
    formatParseResult(result, {
      verbose: options.verbose,
      showAllRows: options.showAllRows,
      showAllErrors: options.showAllErrors,
      showStats: options.stats,
    })
  }

  // Exit code based on success
  process.exit(result.validRows.length > 0 ? 0 : 1)
}

main()
