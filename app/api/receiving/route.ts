import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { autoClearWatchlistIfNoPending } from '@/lib/services/pending-service'

export async function POST(request: NextRequest) {
  try {
    const { orderLineId, productId, receivedQty, remarks } = await request.json()

    if (!receivedQty || receivedQty <= 0) {
      return NextResponse.json({ error: 'receivedQty must be > 0' }, { status: 400 })
    }

    // Find pending by orderLineId or productId
    const pending = await prisma.pendingItem.findFirst({
      where: {
        ...(orderLineId ? { orderLineId } : {}),
        ...(productId ? { productId } : {}),
        remainingQty: { gt: 0 },
      },
      include: { orderLine: true },
    })

    if (!pending) {
      return NextResponse.json({ error: 'No pending item found' }, { status: 404 })
    }

    if (receivedQty > pending.remainingQty) {
      return NextResponse.json({ error: 'receivedQty exceeds remainingQty' }, { status: 400 })
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Create ReceivedItem
      const received = await tx.receivedItem.create({
        data: {
          orderLineId: pending.orderLineId,
          productId: pending.productId,
          receivedQty,
          remarks: remarks || null,
        },
      })

      const newRemaining = pending.remainingQty - receivedQty

      if (newRemaining === 0) {
        await tx.pendingItem.delete({ where: { id: pending.id } })
      } else {
        await tx.pendingItem.update({
          where: { id: pending.id },
          data: { remainingQty: newRemaining },
        })
      }

      return { received, newRemaining }
    })

    // Auto-clear watchlist if nothing pending for this product
    const cleared = await autoClearWatchlistIfNoPending(pending.productId)

    return NextResponse.json({
      success: true,
      orderLineId: pending.orderLineId,
      productId: pending.productId,
      receivedQty,
      remainingQty: updated.newRemaining,
      watchlistCleared: cleared,
    })
  } catch (error) {
    console.error('[RECEIVING] Error:', error)
    return NextResponse.json(
      { error: 'Failed to receive items', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
