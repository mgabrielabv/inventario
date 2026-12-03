/* Productos reales descargados por scripts/seed-products.mjs.
   El JSON es la "tabla" local: se importa en el bundle y se fusiona con el
   catálogo persistido una sola vez, sin duplicar fichas ya existentes. */

import productosReales from '../../data/productos-reales.json'
import type { Product } from '../types'

const PHOTO_HOSTS = /^https?:\/\/(cdn\.dummyjson\.com|images\.openfoodfacts\.org)\//i
const IMPORTED = /^(dj|off)-/
const EXCLUDED_TAGS = /\b(motorcycle|motorcycles|sportbike|sportbikes|scooter|scooters|vehicle|vehicles|automotive|sedan|suv|truck|pickup)\b/i
const EXCLUDED_NAME = /\b(motorcycle|sportbike|scooter|sedan|suv|pickup|camioneta|motocicleta|veh[ií]culo)\b/i

const hashSeed = (id: string): number => {
  let h = 2166136261
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Stock creíble y determinista por id: 0–60, mediana ~18. */
export const credibleStock = (id: string, current: number): number => {
  if (!Number.isFinite(current) || current <= 0) return 0
  const r = hashSeed(id) % 100
  const target = r < 8 ? 0 : r < 20 ? 4 + (hashSeed(id + ':a') % 8) : r < 75 ? 10 + (hashSeed(id + ':b') % 24) : 35 + (hashSeed(id + ':c') % 26)
  return Math.max(0, Math.min(60, target))
}

const isOutOfDomain = (product: Product): boolean => {
  const haystack = [
    product.nombre,
    product.slug,
    product.categoria,
    product.subcategoria ?? '',
    ...(product.etiquetas ?? []),
    ...(product.especificaciones ?? []).map((s) => `${s.clave} ${s.valor}`),
  ].join(' ')
  if (EXCLUDED_TAGS.test((product.etiquetas ?? []).join(' '))) return true
  if (EXCLUDED_NAME.test(product.nombre) || EXCLUDED_NAME.test(product.slug)) return true
  if (EXCLUDED_TAGS.test(haystack) && /\b(motorcycle|vehicle|sportbike|scooter|automotive)\b/i.test(haystack)) return true
  return false
}

/** Sanea precios/stock anómalos y elimina fichas fuera del giro. */
export const sanitizeCatalogProduct = (product: Product): Product | null => {
  if (isOutOfDomain(product)) return null
  const imported = IMPORTED.test(product.id)
  const precioRaw = typeof product.precio === 'number' ? product.precio : null
  const precio = precioRaw !== null && precioRaw > 5000 && imported ? 4999 : precioRaw
  const prevRaw = typeof product.precioAnterior === 'number' ? product.precioAnterior : null
  const precioAnterior = prevRaw !== null && prevRaw > 5000 && imported ? 5499 : prevRaw
  const stock = imported ? credibleStock(product.id, product.stock) : Math.max(0, product.stock)
  const stockMinimo = imported
    ? Math.max(0, Math.min(stock > 0 ? 8 : 5, product.stockMinimo))
    : Math.max(0, product.stockMinimo)
  const stockObjetivo = imported
    ? Math.max(stockMinimo, Math.min(60, product.stockObjetivo || stockMinimo * 2))
    : Math.max(0, product.stockObjetivo)
  const etiquetas = (product.etiquetas ?? [])
    .map((tag) => tag === 'electronics' ? 'electrónica' : tag)
    .filter((tag, index, list) => tag && list.indexOf(tag) === index)
  return {
    ...product,
    precio,
    precioAnterior: precioAnterior !== null && precio !== null && precioAnterior <= precio ? null : precioAnterior,
    stock,
    stockMinimo,
    stockObjetivo,
    etiquetas,
  }
}

const sanitizeImported = (products: unknown[]): Product[] =>
  (products as Product[])
    .map((product) => sanitizeCatalogProduct(product))
    .filter((product): product is Product => product !== null)

export const realProducts = sanitizeImported(productosReales as unknown[])

const isImportedId = (product: Product): boolean => IMPORTED.test(product.id)

/** Solo fotos reales de las dos APIs; descarta SVGs, data URLs e ids locales. */
export const hasRealPhoto = (product: Product): boolean =>
  product.imagenes.some((image) => PHOTO_HOSTS.test(image.trim()))

export const isRealPhotoProduct = (product: Product): boolean =>
  isImportedId(product) && hasRealPhoto(product)

/**
 * Elimina fichas fuera del giro, sin foto real o de relleno, y añade las
 * fichas importadas que falten. Compara por id y código para no duplicar.
 */
export const cleanImportedProducts = (products: Product[]): Product[] => {
  const kept = products
    .map((product) => sanitizeCatalogProduct(product))
    .filter((product): product is Product => product !== null)
    .filter((product) => !isImportedId(product) || isRealPhotoProduct(product))
  return mergeRealProducts(kept)
}

/**
 * Añade las fichas semilla reales que aún no estén en el catálogo.
 * Se compara por id y por código (SKU/código de barras) para no duplicar
 * registros aunque el usuario ya haya editado o borrado alguna ficha.
 */
export const mergeRealProducts = (products: Product[]): Product[] => {
  const ids = new Set<string>()
  const codigos = new Set<string>()
  for (const product of products) {
    ids.add(product.id)
    codigos.add(product.codigo)
  }
  const faltan = realProducts.filter(
    (product) => !ids.has(product.id) && !codigos.has(product.codigo),
  )
  return faltan.length ? [...products, ...faltan] : products
}
