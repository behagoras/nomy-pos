import { prisma } from '../db'

/**
 * Check if a product has any pending items with remaining quantity > 0
 * Returns the existing pending item if found, null otherwise
 */
export async function checkDuplicate(productId: string) {
  return await prisma.pendingItem.findFirst({
    where: {
      productId,
      remainingQty: { gt: 0 },
    },
    include: {
      orderLine: {
        include: {
          orderNote: true,
        },
      },
    },
  })
}

/**
 * Create a new pending item for an order line
 */
export async function createPendingItem(data: {
  orderLineId: string
  productId: string
  remainingQty: number
}) {
  return await prisma.pendingItem.create({
    data: {
      orderLineId: data.orderLineId,
      productId: data.productId,
      remainingQty: data.remainingQty,
    },
  })
}

/**
 * Create a watchlist item when a duplicate is detected
 */
export async function createWatchlistItem(data: {
  productId: string
  attemptedNote: string
  reason: string
}) {
  return await prisma.watchlistItem.create({
    data: {
      productId: data.productId,
      attemptedNote: data.attemptedNote,
      reason: data.reason,
      status: 'open',
    },
  })
}

/**
 * Get all pending items for a product
 */
export async function getPendingItemsForProduct(productId: string) {
  return await prisma.pendingItem.findMany({
    where: { productId },
    include: {
      orderLine: {
        include: {
          orderNote: true,
        },
      },
    },
  })
}

/**
 * Get all watchlist items for a product
 */
export async function getWatchlistItemsForProduct(productId: string) {
  return await prisma.watchlistItem.findMany({
    where: { productId },
    orderBy: { createdAt: 'desc' },
  })
}

/**
 * Clear watchlist items for a product (set status to 'cleared')
 * Used when all pending items for a product are received
 */
export async function clearWatchlistForProduct(productId: string) {
  return await prisma.watchlistItem.updateMany({
    where: {
      productId,
      status: 'open',
    },
    data: {
      status: 'cleared',
      clearedAt: new Date(),
    },
  })
}

/**
 * Auto-clear all OPEN watchlist items for the product if there are no
 * pending items (remainingQty > 0) for that product.
 */
export async function autoClearWatchlistIfNoPending(productId: string) {
  const anyPending = await prisma.pendingItem.findFirst({
    where: { productId, remainingQty: { gt: 0 } },
    select: { id: true },
  })

  if (!anyPending) {
    await clearWatchlistForProduct(productId)
    return true
  }
  return false
}

