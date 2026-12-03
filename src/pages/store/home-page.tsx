import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, ChevronLeft, ChevronRight, Clock3, Dumbbell, Headphones, Heart, Home as HomeIcon,
  LayoutGrid, Laptop, MapPin, PackageCheck, Pause, Play, RotateCcw, Search,
  ShoppingBag, Sparkles, Store, Tag, Truck, UserRound, Wallet, type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { Link } from 'react-router-dom'
import { useCustomer } from '../../app/providers/customer-provider'
import { HomeRail, type HomeRailItem } from '../../components/store/HomeRail'
import { ProductImage } from '../../components/store/ProductImage'
import { banners, type Banner } from '../../data/banners'
import { categoryTiles } from '../../logic/services/catalog'
import { ordersForAccount } from '../../logic/services/customer-auth'
import { pluralize } from '../../logic/services/formatters'
import { getAvailable } from '../../logic/services/stock'
import { useInventoryStore } from '../../logic/store/inventory'
import { useOrdersStore } from '../../logic/store/orders'
import { useRecentStore } from '../../logic/store/recent'
import { useSettingsStore } from '../../logic/store/settings'
import type { Product } from '../../logic/types'
import { bannerMotion, dur, ease } from '../../motion/tokens'

const BANNER_ICONS: Record<Banner['variante'], LucideIcon> = {
  primario: ShoppingBag,
  arcilla: Tag,
  arena: Sparkles,
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Tecnología': Laptop,
  'Accesorios': Headphones,
  'Alimentos y bebidas': ShoppingBag,
  'Hogar y cocina': HomeIcon,
  'Deportes y aire libre': Dumbbell,
  'Cuidado personal': Sparkles,
  'Ofertas': Tag,
  'Novedades': Sparkles,
}

const STEPS: Array<{ icon: LucideIcon; titulo: string; texto: string }> = [
  {
    icon: Search,
    titulo: 'Elige lo que te gusta',
    texto: 'Explora, compara precios y agrega al carrito lo que quieres llevar.',
  },
  {
    icon: ShoppingBag,
    titulo: 'Confirma tus datos',
    texto: 'Dinos cómo quieres recibirlo y cómo prefieres pagar.',
  },
  {
    icon: PackageCheck,
    titulo: 'Recibe y sigue tu pedido',
    texto: 'Te avisamos cuando esté en camino o listo para retirar.',
  },
]

const discount = (product: Product): number => {
  const before = product.precioAnterior
  if (before === null || before <= (product.precio ?? 0)) return 0
  return 1 - (product.precio ?? 0) / before
}

const HeroArt = ({ variante, product }: { variante: Banner['variante']; product?: Product }) => {
  const Icon = BANNER_ICONS[variante]
  return (
    <div className="eshop-hero__art" aria-hidden="true">
      <span className="eshop-hero__stage">
        <svg className="eshop-hero__deco" viewBox="0 0 100 100" focusable="false" aria-hidden="true">
          <circle className="eshop-hero__ring" cx="50" cy="50" r="49" />
          <circle className="eshop-hero__ring eshop-hero__ring--inner" cx="50" cy="50" r="36" />
          <path className="eshop-hero__line" d="M50 1v8M50 91v8M1 50h8M91 50h8" />
        </svg>
        <span className="eshop-hero__halo" />
        {product ? (
          <span className="eshop-hero__product">
            <ProductImage product={product} className="eshop-hero__photo" />
          </span>
        ) : (
          <span className="eshop-hero__glyph"><Icon size={92} strokeWidth={1.1} /></span>
        )}
        <span className="eshop-hero__chip">
          <span className="eshop-hero__chip-tag">Selección destacada</span>
          {product ? product.nombre : 'Compra fácil'}
        </span>
      </span>
    </div>
  )
}

const PromoCarousel = ({ productos }: { productos: Array<Product | undefined> }) => {
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [paused, setPaused] = useState(false)
  const reduce = useReducedMotion() === true
  const touchX = useRef<number | null>(null)
  const total = banners.length
  const active = banners[index] ?? banners[0]!
  const featured = productos[index]

  const goTo = useCallback((position: number) => {
    setDirection(position >= index ? 1 : -1)
    setIndex(((position % total) + total) % total)
  }, [total, index])

  const move = useCallback((step: number) => {
    setDirection(step)
    setIndex((current) => ((current + step) % total + total) % total)
  }, [total])

  useEffect(() => {
    if (reduce || paused) return
    const timer = window.setInterval(() => move(1), bannerMotion.autoplay * 1000)
    return () => window.clearInterval(timer)
  }, [reduce, paused, move, index])

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchX.current = event.changedTouches[0]?.clientX ?? null
  }
  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchX.current
    const end = event.changedTouches[0]?.clientX
    touchX.current = null
    if (start === null || end === undefined) return
    const delta = end - start
    if (Math.abs(delta) < bannerMotion.swipeDistance) return
    move(delta < 0 ? 1 : -1)
  }

  return (
    <section className="eshop-hero" aria-label="Promociones de la tienda" aria-roledescription="carrusel">
      <div
        className="eshop-hero__frame"
        aria-live="off"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div
          key={active.id}
          id={`eshop-hero-slide-${active.id}`}
          className={`eshop-hero__slide eshop-hero__slide--${active.variante}`}
          role="group"
          aria-roledescription="diapositiva"
          aria-label={`${index + 1} de ${total}: ${active.titulo}`}
        >
          <motion.div
            className="eshop-hero__copy"
            initial={reduce ? undefined : { x: direction * bannerMotion.textShift, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: dur.slow, ease: ease.easeOutQuint }}
          >
            <p className="eshop-hero__eyebrow">Selección para ti</p>
            <h1 className="eshop-hero__title">{active.titulo}</h1>
            <p className="eshop-hero__subtitle">{active.subtitulo}</p>
            <Link className="eshop-hero__cta" to={active.ruta}>
              {active.cta}
              <ArrowRight size={18} strokeWidth={1.8} aria-hidden="true" />
            </Link>
            {featured && (
              <Link className="eshop-hero__detail" to={`/tienda/${featured.slug}`}>
                Descubre {featured.nombre}
                <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            )}
          </motion.div>
          <motion.div
            className="eshop-hero__art-layer"
            initial={reduce ? undefined : { x: direction * bannerMotion.artShift, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: dur.slow, ease: ease.easeOutQuint }}
          >
            <HeroArt variante={active.variante} product={featured} />
          </motion.div>
        </div>

        <div className="eshop-hero__controls">
          <div className="eshop-hero__dots" role="group" aria-label="Elegir promoción">
            {banners.map((banner, position) => (
              <button
                type="button"
                key={banner.id}
                className="eshop-hero__dot"
                aria-label={`Promoción ${position + 1}: ${banner.titulo}`}
                aria-current={position === index ? 'true' : undefined}
                aria-controls={`eshop-hero-slide-${banner.id}`}
                onClick={() => goTo(position)}
              />
            ))}
          </div>
          {!reduce && (
            <div className="eshop-hero__progress" aria-hidden="true">
              <span key={`${active.id}-${paused}`} className={paused ? 'is-paused' : ''} />
            </div>
          )}
          <div className="eshop-hero__controls-right">
            {!reduce && (
              <button
                type="button"
                className="eshop-hero__pause"
                aria-pressed={paused}
                aria-label={paused ? 'Reanudar rotación de promociones' : 'Pausar rotación de promociones'}
                onClick={() => setPaused((value) => !value)}
              >
                {paused
                  ? <Play size={15} strokeWidth={1.8} aria-hidden="true" />
                  : <Pause size={15} strokeWidth={1.8} aria-hidden="true" />}
                <span>{paused ? 'Reanudar' : 'Pausar'}</span>
              </button>
            )}
            <div className="eshop-hero__arrows">
              <button
                type="button"
                className="eshop-hero__arrow"
                aria-label="Promoción anterior"
                aria-controls={`eshop-hero-slide-${active.id}`}
                onClick={() => move(-1)}
              >
                <ChevronLeft size={18} strokeWidth={1.8} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="eshop-hero__arrow"
                aria-label="Promoción siguiente"
                aria-controls={`eshop-hero-slide-${active.id}`}
                onClick={() => move(1)}
              >
                <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export const HomePage = () => {
  const products = useInventoryStore((state) => state.products)
  const orders = useOrdersStore((state) => state.orders)
  const { account } = useCustomer()
  const entrega = useSettingsStore((state) => state.settings.entrega)
  const pagos = useSettingsStore((state) => state.settings.pagos)
  const configuredCategories = useSettingsStore((state) => state.settings.catalogo.categorias)
  const recentIds = useRecentStore((state) => state.ids)

  const benefits = useMemo(() => {
    const result: Array<{ id: string; icon: LucideIcon; titulo: string; detalle: string }> = []
    if (entrega.delivery) {
      result.push({
        id: 'delivery', icon: Truck, titulo: 'Delivery a domicilio',
        detalle: 'Recíbelo en la puerta de tu casa.',
      })
    }
    if (entrega.retiro) {
      result.push({
        id: 'retiro', icon: Store, titulo: 'Retiro en tienda',
        detalle: 'Pásalo a buscar cuando te convenga.',
      })
    }
    const methods = [
      pagos.movil && 'móvil',
      pagos.transferencia && 'transferencia',
      pagos.efectivo && 'efectivo',
    ].filter((method): method is string => Boolean(method))
    if (methods.length > 0) {
      result.push({
        id: 'pagos', icon: Wallet, titulo: 'Paga como quieras',
        detalle: methods.join(', '),
      })
    }
    result.push({
      id: 'seguimiento', icon: PackageCheck, titulo: 'Sigue tu pedido',
      detalle: 'Consulta el avance cuando quieras.',
    })
    return result
  }, [entrega, pagos])

  const items = useMemo<HomeRailItem[]>(() => products
    .filter((product) => product.publicado && !product.archivado && product.precio !== null)
    .map((product) => ({ product, available: getAvailable(product, orders) })),
  [products, orders])

  const categories = useMemo(() => {
    const tiles = new Map(categoryTiles(products).map((tile) => [tile.categoria, tile]))
    const byCategory = new Map<string, number>()
    for (const item of items) {
      if (item.available > 0) {
        byCategory.set(item.product.categoria, (byCategory.get(item.product.categoria) ?? 0) + 1)
      }
    }
    const names = [...new Set([...configuredCategories, ...tiles.keys()])]
    return names.map((nombre) => ({
      nombre,
      total: tiles.get(nombre)?.total ?? 0,
      disponibles: byCategory.get(nombre) ?? 0,
      icon: CATEGORY_ICONS[nombre] ?? LayoutGrid,
      sample: tiles.get(nombre)?.sample ?? null,
    }))
  }, [configuredCategories, items, products])

  const byId = useMemo(
    () => new Map(items.map((item) => [item.product.id, item])),
    [items],
  )

  const sales = useMemo(() => {
    const counts = new Map<string, number>()
    for (const order of orders) {
      if (order.estado === 'Cancelado') continue
      for (const line of order.lineas) {
        counts.set(line.productoId, (counts.get(line.productoId) ?? 0) + line.cantidad)
      }
    }
    return counts
  }, [orders])

  const ofertas = useMemo(() => items
    .filter(({ product }) => discount(product) > 0)
    .sort((a, b) => discount(b.product) - discount(a.product))
    .slice(0, 8), [items])

  const masVendidos = useMemo(() => {
    const candidates = [...items].sort((a, b) =>
      (sales.get(b.product.id) ?? 0) - (sales.get(a.product.id) ?? 0)
      || a.product.nombre.localeCompare(b.product.nombre, 'es'))
    const source = sales.size === 0
      ? candidates.filter(({ product }) => product.destacado)
      : candidates
    return source.slice(0, 8)
  }, [items, sales])

  const novedades = useMemo(() => [...items]
    .sort((a, b) => b.product.creadoEn.localeCompare(a.product.creadoEn))
    .slice(0, 8), [items])

  const recientes = useMemo(() => recentIds
    .map((id) => byId.get(id))
    .filter((item): item is HomeRailItem => item !== undefined)
    .slice(0, 8), [byId, recentIds])

  const misPedidos = useMemo(
    () => ordersForAccount(account, orders), [account, orders],
  )
  const ultimoPedido = misPedidos[0]

  const paraRepetir = useMemo(() => {
    const seen = new Set<string>()
    return misPedidos
      .flatMap((order) => order.lineas.map((line) => line.productoId))
      .flatMap((id) => {
        const item = byId.get(id)
        if (!item || seen.has(id)) return []
        seen.add(id)
        return [item]
      })
      .slice(0, 8)
  }, [misPedidos, byId])

  const heroProducts = useMemo<Array<Product | undefined>>(() => [
    ofertas[0]?.product,
    masVendidos[0]?.product,
    novedades[0]?.product,
    misPedidos.flatMap((order) => order.lineas)
      .map((line) => byId.get(line.productoId)?.product)
      .find((product): product is Product => product !== undefined)
      ?? items[0]?.product,
  ], [ofertas, masVendidos, novedades, misPedidos, byId, items])

  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const product of products) {
      if (!product.publicado || product.archivado) continue
      for (const tag of product.etiquetas) {
        const label = tag.trim()
        if (label) counts.set(label, (counts.get(label) ?? 0) + 1)
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
      .slice(0, 12)
      .map(([label]) => label)
  }, [products])

  return (
    <main className="eshop-home">
      <div className="eshop-wrap">
        <PromoCarousel productos={heroProducts} />

        <section className="eshop-benefits" aria-label="Ventajas de comprar aquí">
          <ul className="eshop-benefits__grid">
            {benefits.map(({ id, icon: Icon, titulo, detalle }) => (
              <li className="eshop-benefit" key={id}>
                <span className="eshop-benefit__icon">
                  <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="eshop-benefit__text">
                  <span className="eshop-benefit__title">{titulo}</span>
                  <span className="eshop-benefit__detail">{detalle}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="eshop-categories" aria-labelledby="eshop-categories-title">
          <header className="eshop-section__head">
            <div>
              <p className="eshop-section__eyebrow">Explora</p>
              <h2 className="eshop-section__title" id="eshop-categories-title">Compra por categoría</h2>
              <p className="eshop-section__subtitle">Encuentra lo que buscas sin dar tantas vueltas.</p>
            </div>
            <Link className="eshop-section__link" to="/tienda">
              Ver todo el catálogo <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </header>
          <ul className="eshop-categories__grid">
            {categories.map(({ nombre, total, disponibles, icon: Icon, sample }) => {
              const query = new URLSearchParams({ categoria: nombre })
              return (
                <li key={nombre}>
                  <Link className="eshop-category" to={`/tienda?${query.toString()}`}>
                    <span className="eshop-category__icon">
                      {sample
                        ? <ProductImage product={sample} className="eshop-category__photo" />
                        : <Icon size={24} strokeWidth={1.6} aria-hidden="true" />}
                    </span>
                    <span className="eshop-category__name">{nombre}</span>
                    <span className="eshop-category__count">
                      {disponibles > 0
                        ? `${disponibles} ${pluralize(disponibles, 'disponible', 'disponibles')}`
                        : `${total} ${pluralize(total, 'producto', 'productos')}`}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        <div className="eshop-rails">
          <HomeRail
            id="eshop-repetir"
            titulo="Comprar de nuevo"
            descripcion="Tus últimas compras, listas para repetir."
            items={paraRepetir}
            cargando={false}
            vacio="Cuando hagas tu primera compra, tus productos aparecerán aquí."
            verTodo={{ label: 'Mis pedidos', to: '/cuenta/pedidos' }}
          />
          <HomeRail
            id="eshop-ofertas"
            titulo="Ofertas del día"
            descripcion="Precios especiales para decidirte hoy."
            items={ofertas}
            cargando={false}
            vacio="Pronto habrá ofertas para ti."
            verTodo={{ label: 'Ver catálogo', to: '/tienda?orden=precio-asc' }}
          />
          <HomeRail
            id="eshop-vendidos"
            titulo="Los más vendidos"
            descripcion="Los favoritos de quienes ya compraron."
            items={masVendidos}
            cargando={false}
            verTodo={{ label: 'Ver destacados', to: '/tienda?orden=destacados' }}
          />
          <HomeRail
            id="eshop-novedades"
            titulo="Novedades"
            descripcion="Lo último que llegó a la tienda."
            items={novedades}
            cargando={false}
            verTodo={{ label: 'Ver novedades', to: '/tienda?orden=recientes' }}
          />
          <HomeRail
            id="eshop-recientes"
            titulo="Vistos recientemente"
            descripcion="Retoma donde lo dejaste."
            items={recientes}
            cargando={false}
            vacio="Cuando explores productos, aparecerán aquí."
          />
        </div>

        <section className="eshop-register eshop-personal" aria-labelledby="eshop-personal-title">
          <div className="eshop-register__intro">
            <span className="eshop-register__icon">
              <UserRound size={24} strokeWidth={1.6} aria-hidden="true" />
            </span>
            <p className="eshop-section__eyebrow">Tu espacio</p>
            <h2 className="eshop-register__title" id="eshop-personal-title">Hola, {account?.nombre}</h2>
            <p className="eshop-register__text">
              Retoma donde lo dejaste: pedidos, direcciones y favoritos en un mismo lugar.
            </p>
            <ul className="eshop-personal__links">
              <li>
                <Link to="/cuenta/pedidos">
                  <PackageCheck size={18} strokeWidth={1.7} aria-hidden="true" />
                  <span>Mis pedidos</span>
                  <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link to="/cuenta/direcciones">
                  <MapPin size={18} strokeWidth={1.7} aria-hidden="true" />
                  <span>Direcciones</span>
                  <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link to="/favoritos">
                  <Heart size={18} strokeWidth={1.7} aria-hidden="true" />
                  <span>Favoritos</span>
                  <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>
          <div className="eshop-register__actions">
            <section className="eshop-personal__card card" aria-label="Estado de tu cuenta">
              <p className="eshop-section__eyebrow">
                {ultimoPedido ? 'Tu último pedido' : 'Lista para comprar'}
              </p>
              {ultimoPedido ? (
                <>
                  <p className="eshop-personal__code">{ultimoPedido.codigo}</p>
                  <p className="eshop-personal__state">
                    <Clock3 size={15} strokeWidth={1.7} aria-hidden="true" />
                    {ultimoPedido.estado} · {ultimoPedido.lineas.length}{' '}
                    {pluralize(ultimoPedido.lineas.length, 'producto', 'productos')}
                  </p>
                  <Link className="eshop-personal__detail" to={`/cuenta/pedidos/${ultimoPedido.codigo}`}>
                    Ver detalle <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <>
                  <p className="eshop-personal__state">Tu primera compra aparecerá aquí con su estado.</p>
                  <Link className="eshop-register__button eshop-register__button--primary" to="/tienda">
                    Explorar catálogo <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" />
                  </Link>
                </>
              )}
            </section>
            <p className="eshop-personal__note">
              <RotateCcw size={15} strokeWidth={1.7} aria-hidden="true" />
              «Comprar de nuevo» te devuelve a lo que ya elegiste.
            </p>
          </div>
        </section>

        <section className="eshop-tags" aria-labelledby="eshop-tags-title">
          <header className="eshop-section__head">
            <div>
              <p className="eshop-section__eyebrow">Populares</p>
              <h2 className="eshop-section__title" id="eshop-tags-title">Etiquetas que te pueden gustar</h2>
            </div>
          </header>
          <ul className="eshop-tags__list">
            {tags.map((tag) => (
              <li key={tag}>
                <Link
                  className="eshop-tag"
                  to={`/tienda?q=${encodeURIComponent(tag)}`}
                >
                  <span className="eshop-tag__mark" aria-hidden="true">#</span>
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="eshop-steps" aria-labelledby="eshop-steps-title">
          <header className="eshop-section__head">
            <div>
              <p className="eshop-section__eyebrow">Fácil y rápido</p>
              <h2 className="eshop-section__title" id="eshop-steps-title">¿Cómo comprar?</h2>
            </div>
          </header>
          <ol className="eshop-steps__grid">
            {STEPS.map(({ icon: Icon, titulo, texto }, position) => (
              <li className="eshop-step" key={titulo}>
                <span className="eshop-step__number">{`0${position + 1}`}</span>
                <span className="eshop-step__icon">
                  <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                </span>
                <h3 className="eshop-step__title">{titulo}</h3>
                <p className="eshop-step__text">{texto}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  )
}
