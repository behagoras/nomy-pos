/**
 * Utility functions for Excel parsing
 * These are extracted so they can be used in both the main parser and test scripts
 */

/**
 * Parse quantity value from Excel cell
 * Handles:
 * - Numbers: 20, 10
 * - Strings with numbers: "20", "40/20, 45/20"
 * - Complex formats: extract first number or return null
 */
export function parseQuantity(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null
  }

  // Direct number
  if (typeof value === 'number') {
    return value
  }

  // String with number
  if (typeof value === 'string') {
    // Try to extract first numeric value
    const match = value.match(/\d+/)
    if (match) {
      const num = parseInt(match[0], 10)
      return isNaN(num) ? null : num
    }
  }

  return null
}

/**
 * Check if row is empty (all cells are empty)
 */
export function isEmptyRow(row: unknown[]): boolean {
  if (!row || row.length === 0) return true
  return row.every((cell) => cell === null || cell === undefined || cell === '')
}

/**
 * Find the header row index by looking for "CLAVE" column
 * Returns -1 if not found
 */
export function findHeaderRowIndex(data: unknown[][], maxRows = 15): number {
  for (let i = 0; i < Math.min(maxRows, data.length); i++) {
    const row = data[i] as unknown[]
    if (row && row.some(cell => String(cell).toUpperCase().includes('CLAVE'))) {
      return i
    }
  }
  return -1
}

