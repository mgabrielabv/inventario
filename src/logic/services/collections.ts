import type { Order, Product } from '../types'

/**
 * Colecciones curadas y acotadas para las rutas #/ofertas, #/mas-vendidos y
 * #/novedades. No inventan permisos ni devuelven el catálogo completo.
 */

export type CollectionKey = 'ofertas' | 'mas-vendidos' | 'novedades'

export const COLLECTION_LIMIT = 24
export const MIN_OFFER_DISCOUNT = 0.1
export const NEW_WINDOW_DAYS = 30
export const MIN_NAV_COLLECTION = 4

export const COLLECTION_INFO: Record<CollectionKey, { title: string; description: string; path: string }> = {
  'ofertas': {
    title: 'Ofertas',
    description: 'Productos con descuento de al menos el 10 %, disponibles y ordenados por mayor rebaja.',
    path: '/ofertas',
  },
  'mas-vendidos': {
    title: 'Más vendidos',
    description: 'Los más pedidos, calculados a partir de pedidos reales. Se completa con destacados si falta historial.',
    path: '/mas-vendidos',
  },
  'novedades': {
    title: 'Novedades',
    description: 'Creados o actualizados en los últimos 30 días, o marcados como nuevos.',
    path: '/novedades',
  },
}

const hashSeed = (id: string): number => {
  let h = 2166136261
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const byName = (a: Product, b: Product): number =>
  a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })

const published = (product: Product): boolean =>
  product.publicado !== false && !product.archivado

const available = (product: Product): boolean => published(product) && (product.stock ?? 0) > 0

/** Descuento relativo 0..1 (0 si no hay precio anterior o no hay rebaja real). */
export const discountRate = (product: Product): number => {
  const previous = product.precioAnterior ?? 0
  const price = product.precio ?? 0
  if (previous <= 0 || price <= 0 || previous <= price) return 0
  return (previous - price) / previous
}

/* --- Ofertas ------------------------------------------------------------- */

export const getOfertas = (
  products: Product[],
  limit = COLLECTION_LIMIT,
): Product[] =>
  products
    .filter(available)
    .filter((product) => discountRate(product) >= MIN_OFFER_DISCOUNT)
    .sort((a, b) => discountRate(b) - discountRate(a) || byName(a, b))
    .slice(0, limit)

/* --- Más vendidos -------------------------------------------------------- */

export interface PopularityOptions {
  favorites?: string[]
  recent?: string[]
  limit?: number
}

/** Unidades vendidas por producto en pedidos no cancelados. */
export const unitsSoldByProduct = (orders: Order[]): Map<string, number> => {
  const counts = new Map<string, number>()
  for (const order of orders) {
    if (order.estado === 'Cancelado') continue
    for (const line of order.lineas ?? []) {
      counts.set(line.productoId, (counts.get(line.productoId) ?? 0) + (line.cantidad ?? 0))
    }
  }
  return counts
}

export const getMasVendidos = (
  products: Product[],
  orders: Order[] = [],
  options: PopularityOptions = {},
): Product[] => {
  const limit = options.limit ?? COLLECTION_LIMIT
  const sold = unitsSoldByProduct(orders)
  const favorites = new Set(options.favorites ?? [])
  const recentRank = new Map<string, number>()
  const recent = options.recent ?? []
  recent.forEach((id, index) => recentRank.set(id, recent.length - index))

  const scored = products
    .filter(published)
    .map((product) => ({
      product,
      sold: sold.get(product.id) ?? 0,
      favorite: favorites.has(product.id) ? 1 : 0,
      recent: recentRank.get(product.id) ?? 0,
      destacado: product.destacado ? 1 : 0,
    }))

  const cmp = (a: typeof scored[number], b: typeof scored[number]): number =>
    b.sold - a.sold || b.favorite - a.favorite || b.recent - a.recent || b.destacado - a.destacado || byName(a.product, b.product)

  const conVentas = scored.filter((item) => item.sold > 0).sort(cmp)
  const relleno = scored.filter((item) => item.sold === 0 && item.destacado === 1).sort(cmp)

  const seen = new Set<string>()
  const result: Product[] = []
  for (const item of [...conVentas, ...relleno]) {
    if (seen.has(item.product.id)) continue
    seen.add(item.product.id)
    result.push(item.product)
    if (result.length >= limit) break
  }
  return result
}

/* --- Novedades ----------------------------------------------------------- */

export interface NewnessOptions {
  /** Instante de referencia (ms). Por defecto ahora. */
  now?: number
  /** Si el catálogo comparte fecha única, sembrar fechas escalonadas por id. */
  seedSharedDates?: boolean
  windowDays?: number
  limit?: number
}

/**
 * Siembra fechas escalonadas deterministas (por id) repartidas en los últimos
 * `spanDays` días respecto a `now`, para catálogos importados con fecha única.
 */
export const seedStaggeredDates = (
  products: Product[],
  now = Date.now(),
  spanDays = 45,
): Product[] => {
  if (products.length === 0) return products
  const allSame = products.every((product) =>
    product.creadoEn === products[0]!.creadoEn && product.actualizadoEn === products[0]!.actualizadoEn)
  if (!allSame) return products
  const DAY = 86_400_000
  return products.map((product) => {
    const offsetDays = hashSeed(product.id) % spanDays
    const stamp = new Date(now - offsetDays * DAY).toISOString()
    return { ...product, creadoEn: stamp, actualizadoEn: stamp }
  })
}

const ts = (value: string | undefined): number => {
  const parsed = value ? Date.parse(value) : Number.NaN
  return Number.isFinite(parsed) ? parsed : 0
}

export const getNovedades = (
  products: Product[],
  options: NewnessOptions = {},
): Product[] => {
  const now = options.now ?? Date.now()
  const windowDays = options.windowDays ?? NEW_WINDOW_DAYS
  const limit = options.limit ?? COLLECTION_LIMIT
  const cutoff = now - windowDays * 86_400_000

  const source = options.seedSharedDates === false ? products : seedStaggeredDates(products, now)

  const fresh = source
    .filter(published)
    .filter((product) => {
      if (product.nuevo) return true
      return Math.max(ts(product.creadoEn), ts(product.actualizadoEn)) >= cutoff
    })
    .sort((a, b) =>
      Math.max(ts(b.creadoEn), ts(b.actualizadoEn)) - Math.max(ts(a.creadoEn), ts(a.actualizadoEn)) || byName(a, b))

  return fresh.slice(0, limit)
}

/* --- Resolución por clave ------------------------------------------------ */

export interface CollectionContext {
  orders?: Order[]
  favorites?: string[]
  recent?: string[]
  now?: number
  limit?: number
}

export const getCollection = (
  key: CollectionKey,
  products: Product[],
  context: CollectionContext = {},
): Product[] => {
  const limit = context.limit ?? COLLECTION_LIMIT
  switch (key) {
    case 'ofertas':
      return getOfertas(products, limit)
    case 'mas-vendidos':
      return getMasVendidos(products, context.orders ?? [], {
        favorites: context.favorites,
        recent: context.recent,
        limit,
      })
    case 'novedades':
      return getNovedades(products, { now: context.now, limit })
    default:
      return []
  }
}

/** Una colección con menos de 4 productos no aparece en la navegación. */
export const visibleCollections = (
  keys: CollectionKey[],
  products: Product[],
  context: CollectionContext = {},
): CollectionKey[] =>
  keys.filter((key) => getCollection(key, products, context).length >= MIN_NAV_COLLECTION)
