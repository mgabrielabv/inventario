import { describe, expect, it } from 'vitest'
import {
  COLLECTION_LIMIT, getCollection, getMasVendidos, getNovedades, getOfertas,
  seedStaggeredDates, visibleCollections,
} from './collections'
import type { Order, Product } from '../types'

const product = (overrides: Partial<Product> = {}): Product => ({
  id: 'p1', codigo: '001', slug: 'p1', nombre: 'Laptop 14', categoria: 'Electrónica',
  unidad: 'unidad', stock: 10, stockMinimo: 2, stockObjetivo: 12, ubicacion: 'A-01',
  costo: 100, publicado: true, arquetipo: 'laptop', precio: 200, precioAnterior: null,
  descripcionCorta: 'Ligera', descripcion: 'Para trabajar', especificaciones: [],
  etiquetas: [], destacado: false, imagenes: [], proveedor: '', notas: '',
  archivado: false, creadoEn: '2026-01-01T00:00:00Z', actualizadoEn: '2026-01-01T00:00:00Z',
  ...overrides,
})

const order = (overrides: Partial<Order> = {}): Order => ({
  id: 'o1', codigo: 'IVO-1', fecha: '2026-12-01T00:00:00Z',
  cliente: { nombre: 'Ana', telefono: '0212' },
  entrega: { tipo: 'retiro' },
  lineas: [], subtotal: 0, descuento: 0, envio: 0, total: 0, moneda: 'USD',
  pago: { metodo: 'efectivo', verificado: true }, estado: 'Entregado', historial: [],
  ...overrides,
})

const NOW = Date.parse('2026-12-03T00:00:00Z')

describe('Ofertas', () => {
  it('solo descuento ≥10%, disponibles, ordenado por mayor descuento, máx 24', () => {
    const products = [
      product({ id: 'a', precio: 90, precioAnterior: 100, stock: 5 }), // 10%
      product({ id: 'b', precio: 80, precioAnterior: 100, stock: 5 }), // 20%
      product({ id: 'c', precio: 95, precioAnterior: 100, stock: 5 }), // 5% no
      product({ id: 'd', precio: 90, precioAnterior: 100, stock: 0 }), // sin stock
      product({ id: 'e', precio: 90, precioAnterior: 100, stock: 5, archivado: true }), // archivado
      ...Array.from({ length: 10 }, (_, i) =>
        product({ id: `x${i}`, precio: 50, precioAnterior: 100, stock: 3, nombre: `X${i}` })),
    ]
    const result = getOfertas(products)
    expect(result.length).toBeLessThanOrEqual(COLLECTION_LIMIT)
    expect(result.length).toBe(12)
    expect(result[0]!.id).toBe('x0') // 50% descuento
    expect(result.every((p) => p.precioAnterior! >= p.precio! * 1.1)).toBe(true)
    expect(result.some((p) => p.id === 'c')).toBe(false)
    expect(result.some((p) => p.id === 'd')).toBe(false)
    expect(result.some((p) => p.id === 'e')).toBe(false)
    expect(result.some((p) => p.id === 'a')).toBe(true)
  })

  it('no devuelve el catálogo completo', () => {
    const products = Array.from({ length: 40 }, (_, i) => product({ id: `n${i}`, precio: 100, precioAnterior: 100 }))
    expect(getOfertas(products)).toEqual([])
  })
})

describe('Más vendidos', () => {
  it('ranking por unidades vendidas en pedidos no cancelados', () => {
    const products = [product({ id: 'a' }), product({ id: 'b' }), product({ id: 'c' })]
    const orders = [
      order({ id: '1', lineas: [{ productoId: 'a', nombre: 'a', codigo: 'a', precioUnit: 1, cantidad: 2 }] }),
      order({ id: '2', lineas: [
        { productoId: 'a', nombre: 'a', codigo: 'a', precioUnit: 1, cantidad: 1 },
        { productoId: 'b', nombre: 'b', codigo: 'b', precioUnit: 1, cantidad: 5 },
      ] }),
      order({ id: '3', estado: 'Cancelado', lineas: [{ productoId: 'c', nombre: 'c', codigo: 'c', precioUnit: 1, cantidad: 99 }] }),
    ]
    const result = getMasVendidos(products, orders)
    expect(result[0]!.id).toBe('b') // 5 vendidas
    expect(result[1]!.id).toBe('a') // 3 vendidas
    expect(result.some((p) => p.id === 'c')).toBe(false) // cancelado no cuenta; sin venta no entra
  })

  it('completa con destacado cuando no hay ventas suficientes; máx 24', () => {
    const products = Array.from({ length: 30 }, (_, i) =>
      product({ id: `d${i}`, destacado: true, nombre: `D${i}` }))
    const result = getMasVendidos(products, [], {})
    expect(result.length).toBe(24)
  })

  it('nunca devuelve el catálogo completo', () => {
    const products = Array.from({ length: 50 }, (_, i) => product({ id: `n${i}` }))
    expect(getMasVendidos(products, []).length).toBeLessThanOrEqual(COLLECTION_LIMIT)
  })
})

describe('Novedades', () => {
  it('últimos 30 días o nuevo; máx 24', () => {
    const fresh = product({ id: 'fresh', creadoEn: '2026-11-20T00:00:00Z', actualizadoEn: '2026-11-20T00:00:00Z' })
    const old = product({ id: 'old', creadoEn: '2026-01-01T00:00:00Z', actualizadoEn: '2026-01-01T00:00:00Z' })
    const nuevo = product({ id: 'nuevo', nuevo: true, creadoEn: '2025-01-01T00:00:00Z', actualizadoEn: '2025-01-01T00:00:00Z' })
    const result = getNovedades([old, fresh, nuevo], { now: NOW, seedSharedDates: false })
    expect(result.some((p) => p.id === 'fresh')).toBe(true)
    expect(result.some((p) => p.id === 'nuevo')).toBe(true)
    expect(result.some((p) => p.id === 'old')).toBe(false)
    expect(result.length).toBeLessThanOrEqual(COLLECTION_LIMIT)
  })

  it('respeta la ventana de 30 días', () => {
    const products = [product({ id: 'edge', creadoEn: '2026-11-03T00:00:00Z', actualizadoEn: '2026-11-03T00:00:00Z' })]
    expect(getNovedades(products, { now: NOW, seedSharedDates: false }).length).toBe(1)
    const outside = [product({ id: 'out', creadoEn: '2026-10-01T00:00:00Z', actualizadoEn: '2026-10-01T00:00:00Z' })]
    expect(getNovedades(outside, { now: NOW, seedSharedDates: false }).length).toBe(0)
  })

  it('siembra fechas escalonadas deterministas por id cuando la fecha es única', () => {
    const products = Array.from({ length: 20 }, (_, i) =>
      product({ id: `s${i}`, creadoEn: '2026-01-01T00:00:00Z', actualizadoEn: '2026-01-01T00:00:00Z' }))
    const seeded = seedStaggeredDates(products, NOW)
    const dates = seeded.map((p) => p.creadoEn)
    expect(new Set(dates).size).toBeGreaterThan(1)
    expect(seeded.map((p) => p.creadoEn).sort()).toEqual([...dates].sort())
    // determinista
    expect(seedStaggeredDates(products, NOW)).toEqual(seeded)
    expect(getNovedades(products, { now: NOW }).length).toBeGreaterThan(0)
  })
})

describe('colecciones', () => {
  it('getCollection y visibleCollections (<4 no se muestra)', () => {
    const products = Array.from({ length: 5 }, (_, i) => product({ id: `a${i}`, precio: 50, precioAnterior: 100, stock: 5 }))
    expect(getCollection('ofertas', products).length).toBeLessThanOrEqual(COLLECTION_LIMIT)
    expect(visibleCollections(['ofertas', 'mas-vendidos'], [product({ id: 'x' })])).not.toContain('ofertas')
  })
})
