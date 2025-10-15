import { prisma } from '../db'

export interface ProductData {
  codeGheller: string
  description: string
  codeNomy?: string | null
}

/**
 * Upsert a product by codeGheller.
 * Updates description and codeNomy if product exists.
 */
export async function upsertProduct(data: ProductData) {
  const normalized = {
    codeGheller: data.codeGheller.trim().toUpperCase(),
    description: data.description.trim(),
    codeNomy: data.codeNomy?.trim() || null,
  }

  return await prisma.product.upsert({
    where: { codeGheller: normalized.codeGheller },
    update: {
      description: normalized.description,
      codeNomy: normalized.codeNomy,
      updatedAt: new Date(),
    },
    create: {
      codeGheller: normalized.codeGheller,
      description: normalized.description,
      codeNomy: normalized.codeNomy,
    },
  })
}

/**
 * Find product by codeGheller
 */
export async function findProductByCode(codeGheller: string) {
  return await prisma.product.findUnique({
    where: { codeGheller: codeGheller.trim().toUpperCase() },
  })
}

/**
 * Find product by codeNomy (secondary code)
 */
export async function findProductByNomyCode(codeNomy: string) {
  return await prisma.product.findFirst({
    where: { codeNomy: codeNomy.trim() },
  })
}

