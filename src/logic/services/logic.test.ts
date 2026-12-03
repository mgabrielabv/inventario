import { beforeEach, describe, expect, it } from 'vitest'
import { initialOrders, initialProducts } from '../../data/products'
import { defaultFilters, filterCatalog, parseFilters, serializeFilters } from './catalog'
import { formatMoney, calcTotals, calcShipping, roundMoney } from './pricing'
import { can, denyReason } from './permissions'
import { getUsers, hashPassword, saveUsers } from './auth'
import { KEYS, safeStorage } from './storage'
import { normalizeEscenario } from './stage'
import { cleanImportedProducts, credibleStock, sanitizeCatalogProduct } from './real-products'
import { useInventoryStore } from '../store/inventory'
import { normalizeText, slugify } from './formatters'
import { validateCheckout, validateMovementQuantity, validatePhone, validateProductDraft } from './validation'
import {
  applyMovement, buildVoidMovement, compareUrgency, getAvailable, getInventorySummary,
  getProductStatus, getReserved, getStoreStatus, needsReplenishment,
} from './stock'
import {
  createOrder, deliveryMovements, findStockConflicts, generateOrderCode, nextStatus, transitionOrder,
} from './orders'
import type { Movement, Order, Product, User } from '../types'

const product = (overrides: Partial<Product> = {}): Product => ({
  ...initialProducts[0]!,
  id: 'p-test', codigo: 'T-001', slug: 'producto-de-prueba', nombre: 'Producto de prueba',
  stock: 10, stockMinimo: 4, stockObjetivo: 12, precio: 20, publicado: true,
  archivado: false, ...overrides,
})

const order = (estado: Order['estado'], cantidad: number): Order => ({
  id: `o-${estado}`, codigo: `PED-2026-${estado}`, fecha: new Date().toISOString(),
  cliente: { nombre: 'Cliente', telefono: '04241234567' },
  entrega: { tipo: 'retiro' },
  lineas: [{ productoId: 'p-test', nombre: 'Producto de prueba', codigo: 'T-001', precioUnit: 20, cantidad }],
  subtotal: 20 * cantidad, descuento: 0, envio: 0, total: 20 * cantidad, moneda: 'USD',
  pago: { metodo: 'efectivo', verificado: false }, estado,
  historial: [{ estado, fecha: new Date().toISOString() }],
})

const settings = {
  ...defaults(),
}

function defaults() {
  return {
    tienda: { nombre: 'Tienda demo', direccion: 'Av. Principal', horario: 'Lun a Vie', telefono: '0424', whatsapp: '58424' },
    entrega: {
      retiro: true, delivery: true, zonas: [{ nombre: 'Caracas', tarifa: 5 }],
      envioGratisDesde: 100, ventanas: ['09:00 – 12:00'],
    },
    pagos: {
      efectivo: true, transferencia: true, datosTransferencia: 'Banco demo',
      movil: true, datosMovil: '0424-0000000', tarjetaDemo: true,
    },
    promociones: { cupones: [] },
    moneda: { codigo: 'USD', tasaVES: null, fechaTasa: null, mostrarSecundario: false },
    catalogo: { categorias: ['Electrónica'], unidades: ['unidad' as const], ubicaciones: ['A-01'] },
    maxPorPedido: 20,
  }
}

describe('stock y reservas', () => {
  it('cuenta solo pedidos activos como reservado', () => {
    const orders = [order('Pendiente', 2), order('Listo', 3), order('Entregado', 4), order('Cancelado', 5)]
    expect(getReserved('p-test', orders)).toBe(5)
    expect(getAvailable(product(), orders)).toBe(5)
  })

  it('deriva estados a partir de existencias disponibles', () => {
    expect(getStoreStatus(0)).toEqual({ status: 'agotado', label: 'Agotado' })
    expect(getStoreStatus(3).label).toBe('Quedan 3')
    expect(getStoreStatus(9).label).toBe('Disponible')
    expect(getProductStatus(product({ stock: 2 }), [order('Confirmado', 1)]).status).toBe('critico')
    expect(needsReplenishment(product({ stock: 5 }))).toBe(false)
    expect(compareUrgency(product({ stock: 1 }), product({ stock: 8 }))).toBeLessThan(0)
  })

  it('aplica entradas, salidas y ajustes con validación', () => {
    const item = product()
    expect(applyMovement(item, { productoId: item.id, tipo: 'Entrada', cantidad: 5, motivo: 'Compra' }).product.stock).toBe(15)
    expect(applyMovement(item, { productoId: item.id, tipo: 'Salida', cantidad: 4, motivo: 'Venta' }).product.stock).toBe(6)
    expect(applyMovement(item, { productoId: item.id, tipo: 'Ajuste', cantidad: 7, motivo: 'Ajuste por conteo' }).product.stock).toBe(7)
    expect(() => applyMovement(item, { productoId: item.id, tipo: 'Salida', cantidad: 11, motivo: 'Venta' })).toThrow()
    expect(validateMovementQuantity('Salida', 11, 10)).toContain('insuficiente')
  })

  it('resume pedidos por atender y ventas del día', () => {
    const ahora = new Date('2026-05-10T12:00:00.000Z')
    const ayer = new Date('2026-05-09T12:00:00.000Z')
    const movements: Movement[] = [
      {
        id: 'm-hoy', fecha: ahora.toISOString(), productoId: 'p-test',
        productoNombre: 'Producto de prueba', tipo: 'Entrada', cantidad: 4,
        stockAntes: 10, stockDespues: 14, motivo: 'Compra', referencia: '', nota: '', usuario: 'admin',
      },
      {
        id: 'm-ayer', fecha: ayer.toISOString(), productoId: 'p-test',
        productoNombre: 'Producto de prueba', tipo: 'Salida', cantidad: 2,
        stockAntes: 14, stockDespues: 12, motivo: 'Venta', referencia: '', nota: '', usuario: 'admin',
      },
    ]
    const orders: Order[] = [
      order('Pendiente', 1), order('Pendiente', 2),
      { ...order('Entregado', 3), fecha: ahora.toISOString(), total: 60 },
      { ...order('Entregado', 4), fecha: ayer.toISOString(), total: 80 },
    ]

    const summary = getInventorySummary([product()], movements, orders, ahora)
    expect(summary.pedidosPorAtender).toBe(2)
    expect(summary.ventasHoy).toBe(60)
    expect(summary.todayEntries).toBe(1)
    expect(summary.todayExits).toBe(0)
  })

  it('anula un movimiento invirtiendo el efecto', () => {
    const item = product()
    const original = {
      id: 'mov-1', fecha: new Date().toISOString(), productoId: item.id, productoNombre: item.nombre,
      tipo: 'Entrada' as const, cantidad: 3, stockAntes: 10, stockDespues: 13,
      motivo: 'Compra' as const, referencia: 'F-1', nota: '', usuario: 'admin',
    }
    const reversed = buildVoidMovement(original, item, 'admin', 'Prueba')
    expect(reversed.tipo).toBe('Salida')
    expect(reversed.stockDespues).toBe(7)
  })
})

describe('pedidos', () => {
  it('genera códigos consecutivos por año', () => {
    const ahora = new Date('2026-05-10T12:00:00.000Z')
    expect(generateOrderCode(initialOrders, ahora)).toMatch(/^IVO-2026-\d{6}$/)
  })

  it('rechaza un pedido cuando el stock cambió', () => {
    const item = product({ stock: 1 })
    const cart = [{ productoId: item.id, cantidad: 3, agregadoEn: new Date().toISOString() }]
    expect(findStockConflicts(cart, [item], [])).toHaveLength(1)
    expect(() => createOrder({
      products: [item], orders: [], cart, cliente: { nombre: 'Ana', telefono: '04241234567' },
      entrega: { tipo: 'retiro' }, pago: { metodo: 'efectivo' }, settings,
    })).toThrow()
  })

  it('crea un pedido pendiente y respeta el flujo de estados', () => {
    const item = product()
    const cart = [{ productoId: item.id, cantidad: 2, agregadoEn: new Date().toISOString() }]
    const created = createOrder({
      products: [item], orders: [], cart, cliente: { nombre: 'Ana', telefono: '04241234567' },
      entrega: { tipo: 'retiro' }, pago: { metodo: 'efectivo' }, settings,
    })
    expect(created.estado).toBe('Pendiente')
    expect(created.total).toBe(40)
    expect(nextStatus('Pendiente')).toBe('Confirmado')
    const confirmed = transitionOrder(created, 'Confirmado', 'admin')
    expect(confirmed.historial).toHaveLength(2)
    expect(() => transitionOrder(created, 'Listo', 'admin')).toThrow()
    expect(deliveryMovements(confirmed)[0]).toMatchObject({ tipo: 'Salida', motivo: 'Venta', cantidad: 2 })
  })
})

describe('catálogo, precios y permisos', () => {
  const catalog = [product(), product({ id: 'p-2', codigo: 'T-002', slug: 'otro', nombre: 'Otro artículo', precio: 10, stock: 0, destacado: false })]

  it('filtra, ordena y serializa filtros', () => {
    const filters = { ...defaultFilters(), q: 'otro', orden: 'precio-asc' as const }
    expect(filterCatalog(catalog, filters, []).map((item) => item.id)).toEqual(['p-2'])
    expect(filterCatalog(catalog, { ...defaultFilters(), solo: true }, []).map((item) => item.id)).toEqual(['p-test'])
    expect(parseFilters(serializeFilters(filters))).toEqual(filters)
  })

  it('calcula envío y totales con umbral de envío gratis', () => {
    const entrega = { tipo: 'delivery' as const, zona: 'Caracas' }
    expect(calcShipping(entrega, settings, 10)).toBe(5)
    expect(calcShipping(entrega, settings, 100)).toBe(0)
    const lineas = [{ productoId: 'x', nombre: 'x', codigo: 'x', precioUnit: 20, cantidad: 2 }]
    expect(calcTotals(lineas, entrega, settings)).toMatchObject({ subtotal: 40, envio: 5, total: 45 })
    expect(roundMoney(1.005)).toBe(1.01)
    expect(formatMoney(35)).toBe('USD 35,00')
    expect(formatMoney(815)).toBe('USD 815,00')
  })

  it('aplica la matriz de permisos', () => {
    const admin = { id: 'u1', username: 'admin', name: 'Admin', role: 'Administrador' as const }
    const operador = { id: 'u2', username: 'op', name: 'Op', role: 'Operador' as const }
    expect(can(admin, 'configurar')).toBe(true)
    expect(can(operador, 'configurar')).toBe(false)
    expect(can(operador, 'registrar:movimiento')).toBe(true)
    expect(can(null, 'ver:panel')).toBe(false)
  })
})

describe('validación y formato', () => {
  it('valida teléfonos, checkout y fichas de producto', () => {
    expect(validatePhone('0424-1234567')).toBeNull()
    expect(validatePhone('123')).toContain('formato')
    expect(validateCheckout({
      nombre: 'Ana Pérez', telefono: '0424-1234567', email: 'ana@ejemplo.com',
      entrega: 'delivery', direccion: 'Calle 1', zona: 'Caracas', acepta: true,
    })).toEqual({})
    expect(validateProductDraft({
      codigo: '', nombre: '', categoria: 'Otras', unidad: 'unidad', stockInicial: -1,
      stockMinimo: 0, stockObjetivo: 0, ubicacion: '', costo: null, precio: null,
      proveedor: '', notas: '',
    }).codigo).toBeDefined()
  })

  it('normaliza texto y slugs sin acentos', () => {
    expect(normalizeText('Café')).toBe('cafe')
    expect(slugify('Laptop 14" — Nueva')).toBe('laptop-14-nueva')
  })

  it('hasha credenciales demo con sal', async () => {
    const admin = await hashPassword('admin123', 'inv-admin-2026')
    const operador = await hashPassword('operador123', 'inv-operador-2026')
    const catalogo = await hashPassword('catalogo123', 'inv-catalogo-2026')
    expect(admin).toBe('55a6c758f93e02d2d236a1252c0b41819e7a65f9e57863e4a79b1a0b827b7c3e')
    expect(operador).toBe('04f102745831d6142633e63d90c704f5825b6102af8fb44b37d9383febb0cf3d')
    expect(catalogo).toBe('3930996feb56cb5ebf592deb3f150f297bef8c1cabcbec681ffb7f042e910b50')
  })
})

describe('permisos por rol', () => {
  const admin: User = { id: 'u1', username: 'admin', name: 'Admin', role: 'Administrador' }
  const operador: User = { id: 'u2', username: 'op', name: 'Op', role: 'Operador' }
  const catalogador: User = { id: 'u3', username: 'cat', name: 'Cat', role: 'Catalogador' }

  it('aplica la matriz completa', () => {
    expect(can(admin, 'configurar')).toBe(true)
    expect(can(admin, 'editar:contenido')).toBe(true)
    expect(can(admin, 'gestionar:usuarios')).toBe(true)
    expect(can(operador, 'configurar')).toBe(false)
    expect(can(operador, 'gestionar:usuarios')).toBe(false)
    expect(can(operador, 'editar:contenido')).toBe(true)
    expect(can(operador, 'registrar:movimiento')).toBe(true)
    expect(can(operador, 'ver:reportes')).toBe(true)
    expect(can(catalogador, 'ver:panel')).toBe(true)
    expect(can(catalogador, 'editar:contenido')).toBe(true)
    expect(can(catalogador, 'crear:producto')).toBe(true)
    expect(can(catalogador, 'registrar:movimiento')).toBe(false)
    expect(can(catalogador, 'editar:precio')).toBe(false)
    expect(can(catalogador, 'editar:producto')).toBe(false)
    expect(can(catalogador, 'avanzar:pedido')).toBe(false)
    expect(can(catalogador, 'configurar')).toBe(false)
    expect(can(catalogador, 'ver:reportes')).toBe(false)
    expect(can(catalogador, 'ver:clientes')).toBe(false)
    expect(can(null, 'ver:panel')).toBe(false)
  })

  it('devuelve motivo de denegación', () => {
    expect(denyReason('registrar:movimiento')).toContain('movimientos')
    expect(denyReason('editar:precio')).toContain('precios')
    expect(denyReason('configurar')).toContain('Configuración')
  })
})

describe('usuarios y siembra', () => {
  beforeEach(() => {
    safeStorage.removeItem(KEYS.users)
  })

  it('siembra usuarios demo faltantes sin borrar existentes', () => {
    saveUsers([{
      id: 'u-custom', username: 'ana', name: 'Ana', role: 'Operador',
      salt: 's', passwordHash: 'h', active: true, creadoEn: '2026-01-01T00:00:00.000Z',
    }])
    const users = getUsers()
    expect(users.some((u) => u.username === 'ana')).toBe(true)
    expect(users.some((u) => u.username === 'admin')).toBe(true)
    expect(users.some((u) => u.username === 'operador')).toBe(true)
    expect(users.some((u) => u.username === 'catalogo')).toBe(true)
    expect(users.filter((u) => u.username === 'ana')).toHaveLength(1)
  })
})

describe('permisos en store de inventario', () => {
  const catalogador: User = { id: 'u-cat', username: 'catalogo', name: 'Catálogo', role: 'Catalogador' }

  beforeEach(() => {
    useInventoryStore.getState().replaceAll([product({ id: 'p-store', codigo: 'S-001', nombre: 'Store test' })], [])
  })

  it('Catalogador no puede registrar movimiento directamente', () => {
    expect(() => useInventoryStore.getState().addMovement({
      productoId: 'p-store', tipo: 'Entrada', cantidad: 1, motivo: 'Compra', usuario: 'Catálogo',
    }, catalogador)).toThrow(/permiso|movimientos/i)
  })

  it('Catalogador no puede editar precio directamente', () => {
    expect(() => useInventoryStore.getState().updateProduct('p-store', { precio: 99 }, catalogador))
      .toThrow(/permiso|precios/i)
  })

  it('Catalogador solo crea borradores sin stock inicial', () => {
    expect(() => useInventoryStore.getState().addProduct({
      codigo: 'S-002', nombre: 'Borrador', categoria: 'Otras', unidad: 'unidad',
      stockInicial: 0, stockMinimo: 0, stockObjetivo: 0, ubicacion: '', costo: null,
      precio: 10, proveedor: '', notas: '', publicado: true,
    }, 'Catálogo', catalogador)).toThrow(/borrador/i)
  })
})

describe('migración y saneamiento de catálogo', () => {
  it('normaliza escenario legacy noche a obsidiana', () => {
    expect(normalizeEscenario('noche')).toBe('obsidiana')
    expect(normalizeEscenario('natural')).toBe('natural')
    expect(normalizeEscenario('inexistente')).toBeUndefined()
  })

  it('migra productos persistidos a v11 con campos de contenido', () => {
    const migrate = useInventoryStore.persist.getOptions().migrate as ((s: unknown, v: number) => unknown) | undefined
    expect(migrate).toBeTypeOf('function')
    const result = migrate!({
      products: [{
        id: 'p-old', codigo: 'OLD-1', nombre: 'Viejo', categoria: 'Otras', unidad: 'unidad',
        stock: 5, stockMinimo: 1, stockObjetivo: 2, ubicacion: '', costo: null,
        publicado: true, arquetipo: 'paquete', precio: 10, precioAnterior: null,
        descripcionCorta: '', descripcion: '', especificaciones: [], etiquetas: [],
        destacado: false, imagenes: [], escenario: 'noche', proveedor: '', notas: '',
        archivado: false, creadoEn: '2026-01-01T00:00:00.000Z', actualizadoEn: '2026-01-01T00:00:00.000Z',
      }],
      movements: [],
    }, 10) as { products: Product[] }
    expect(result.products[0]?.escenario).toBe('obsidiana')
    expect(result.products[0]).toHaveProperty('editadoPor')
    expect(result.products[0]).toHaveProperty('contenidoEditadoEn')
  })

  it('excluye vehículos/motocicletas importados', () => {
    const moto = product({ id: 'dj-moto', nombre: 'Sportbike 300', slug: 'sportbike-300', etiquetas: ['motorcycle'], precio: 99999 })
    expect(sanitizeCatalogProduct(moto)).toBeNull()
    const cleaned = cleanImportedProducts([moto, product({ id: 'p-ok', nombre: 'Lámpara' })])
    expect(cleaned.some((p) => p.id === 'dj-moto')).toBe(false)
  })

  it('limita stock y precio anómalo de importados', () => {
    const imported = product({ id: 'dj-1', stock: 500, stockMinimo: 90, stockObjetivo: 900, precio: 9000, precioAnterior: 12000 })
    const sane = sanitizeCatalogProduct(imported)
    expect(sane).not.toBeNull()
    expect(sane!.stock).toBeGreaterThanOrEqual(0)
    expect(sane!.stock).toBeLessThanOrEqual(60)
    expect(sane!.precio).toBeLessThanOrEqual(5000)
    expect(credibleStock('dj-1', 500)).toBeLessThanOrEqual(60)
  })
})
