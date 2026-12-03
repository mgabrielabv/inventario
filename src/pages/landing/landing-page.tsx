import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, Boxes, Check, ChevronRight, Compass, Headphones, Heart,
  Home, Lock, Mail, MapPin, Package, Search, ShieldCheck, ShoppingBag,
  Sparkles, Truck, UserRound, type LucideIcon,
} from 'lucide-react'
import {
  useCallback, useEffect, useMemo, useRef, useState,
  type PointerEvent, type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import { BRAND, brandInitial } from '../../config/brand'
import { LivingBackground } from '../../components/landing/LivingBackground'
import { LandingNav } from '../../components/landing/LandingNav'
import { BentoVisual, type BentoArea } from '../../components/landing/BentoVisual'
import { ProductImage } from '../../components/store/ProductImage'
import { Reveal } from '../../motion/components/Reveal'
import { RollingNumber } from '../../motion/components/RollingNumber'
import { IsoMiniBox } from '../../components/art/IsoMiniBox'
import {
  cinematicCopy, cinematicTitle, cinematicVariants,
} from '../../motion/variants'
import { pluralize } from '../../logic/services/formatters'
import { localImageFor } from '../../logic/services/local-images'
import { formatMoney } from '../../logic/services/pricing'
import { realProducts } from '../../logic/services/real-products'
import { DEFAULT_CATEGORIES, type Escenario, type Product } from '../../logic/types'
import { HeroScene } from './HeroScene'

type Benefit = {
  titulo: string
  texto: string
  area: BentoArea
}

const BENEFICIOS: Benefit[] = [
  {
    titulo: 'Compra con confianza',
    area: 'a',
    texto: 'Precios claros y existencias reales. Lo que ves es lo que hay.',
  },
  {
    titulo: 'Tu pedido, siempre a la vista',
    area: 'b',
    texto: 'Sigue cada avance desde cualquier dispositivo.',
  },
  {
    titulo: 'Selección que inspira',
    area: 'c',
    texto: 'Novedades cada semana, sin perder lo que ya te gusta.',
  },
  {
    titulo: 'Todo en un solo lugar',
    area: 'd',
    texto: 'Seis departamentos reales para casa y día a día.',
  },
  {
    titulo: 'Precios que se entienden',
    area: 'e',
    texto: 'Sin letra pequeña: sabes cuánto pagas desde el principio.',
  },
  {
    titulo: 'Guarda lo que te gusta',
    area: 'f',
    texto: 'Tus favoritos te esperan en tu cuenta.',
  },
  {
    titulo: 'Tus datos bien guardados',
    area: 'g',
    texto: 'Direcciones y compras listas para la próxima vez.',
  },
]

type Paso = { titulo: string; texto: string; demo: 'cuenta' | 'buscar' | 'pedido' }

const PASOS: Paso[] = [
  {
    titulo: 'Crea tu cuenta', demo: 'cuenta',
    texto: 'Con tu correo y una contraseña guardarás tus datos para la próxima vez.',
  },
  {
    titulo: 'Elige y confirma', demo: 'buscar',
    texto: 'Explora el catálogo, elige entrega o retiro y confirma; el pago es simulado.',
  },
  {
    titulo: 'Recibe y sigue', demo: 'pedido',
    texto: 'Te avisamos del avance y puedes consultar tu pedido en todo momento.',
  },
]

type Chapter = {
  categoria: string
  titulo: string
  texto: string
  escenario: Escenario
  id: string
}

const CAPITULOS: Chapter[] = [
  {
    categoria: 'Tecnología', titulo: 'Tecnología que acompaña', escenario: 'estudio',
    texto: 'Equipos para trabajar, crear y desconectar, elegidos con calma.', id: 'dj-123',
  },
  {
    categoria: 'Accesorios', titulo: 'El detalle que lo cambia', escenario: 'obsidiana',
    texto: 'Audio, relojes y pequeños esenciales que se notan cada día.', id: 'dj-101',
  },
  {
    categoria: 'Hogar y cocina', titulo: 'Una casa más tuya', escenario: 'arena',
    texto: 'Espacios cálidos y útiles pensados para vivirlos a diario.', id: 'dj-12',
  },
  {
    categoria: 'Alimentos y bebidas', titulo: 'La despensa, resuelta', escenario: 'natural',
    texto: 'Lo de siempre y lo nuevo, sin darle más vueltas.', id: 'off-8000500426494',
  },
]

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Tecnología': Boxes,
  'Accesorios': Headphones,
  'Alimentos y bebidas': Sparkles,
  'Hogar y cocina': MapPin,
  'Deportes y aire libre': Compass,
  'Cuidado personal': ShieldCheck,
}

const PRODUCT_BY_ID = new Map(realProducts.map((product) => [product.id, product]))
const chapterProducts = CAPITULOS.map((capitulo) => ({
  ...capitulo,
  product: PRODUCT_BY_ID.get(capitulo.id),
})).filter((capitulo): capitulo is Chapter & { product: Product } => Boolean(capitulo.product))

const SEARCH_PRODUCTS = ['dj-101', 'dj-123', 'dj-106']
  .map((id) => PRODUCT_BY_ID.get(id))
  .filter((product): product is Product => Boolean(product && localImageFor(product.id)))
  .slice(0, 3)

/**
 * Capítulos del escaparate. El estado del capítulo vive aquí para que el
 * scroll no vuelva a renderizar toda la portada (incluido el fondo y el hero).
 */
const Showcase = ({ reduce }: { reduce: boolean | null }) => {
  const [capitulo, setCapitulo] = useState(0)
  const capitulosRef = useRef<Array<HTMLLIElement | null>>([])

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const activo = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (activo) setCapitulo(Number((activo.target as HTMLElement).dataset.index ?? 0))
    }, { threshold: [0.35, 0.6], rootMargin: '-18% 0px -18% 0px' })
    for (const item of capitulosRef.current) if (item) observer.observe(item)
    return () => observer.disconnect()
  }, [])

  const activo = chapterProducts[capitulo] ?? chapterProducts[0]
  return (
    <section className="landing-showcase" id="escaparate" aria-labelledby="landing-showcase-title">
      <div className="landing__wrap landing-showcase__head">
        <div>
          <p className="landing-eyebrow">Escaparate</p>
          <h2 className="landing-section__title" id="landing-showcase-title">
            Una muestra real de lo que te espera
          </h2>
        </div>
        <Link className="landing-section__link" to="/cuenta/registro">
          Ver todo al crear tu cuenta <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="landing__wrap landing-showcase__layout">
        <div className="landing-showcase__sticky">
          <AnimatePresence mode="wait">
            {activo && (
              <motion.article
                key={activo.id}
                className="landing-showcase__stage"
                data-escenario={activo.escenario}
                initial={reduce ? undefined : { opacity: 0, rotateY: -6, scale: 0.98 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, rotateY: 6, scale: 0.98 }}
                transition={{ duration: reduce ? 0.12 : 0.42, ease: easeOut }}
              >
                <div className="landing-showcase__art">
                  <ProductImage product={activo.product} />
                </div>
                <div className="landing-showcase__stage-copy">
                  <p className="landing-eyebrow">{activo.categoria}</p>
                  <h3>{activo.titulo}</h3>
                  <p>{activo.texto}</p>
                  <p className="landing-showcase__price">{formatMoney(activo.product.precio ?? 0)}</p>
                </div>
              </motion.article>
            )}
          </AnimatePresence>
        </div>
        <ol className="landing-showcase__chapters">
          {chapterProducts.map((item, index) => (
            <li
              key={item.id}
              ref={(node) => { capitulosRef.current[index] = node }}
              data-index={index}
              className={index === capitulo ? 'is-active' : ''}
            >
              <span className="landing-showcase__index">0{index + 1}</span>
              <h3>{item.titulo}</h3>
              <p>{item.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

const HowDemoCuenta = ({ reduce }: { reduce: boolean }) => (
  <div className={`how-demo how-demo--account${reduce ? ' is-final' : ''}`} aria-hidden="true">
    <div className="how-demo__form-card">
      <div className="how-demo__form-head">
        <span className="how-demo__form-dot" /><span className="how-demo__form-dot" /><span className="how-demo__form-dot" />
      </div>
      <label className="how-demo__field">
        <span className="how-demo__field-label"><UserRound size={13} /> Nombre</span>
        <span className="how-demo__field-input"><span className="how-demo__type how-demo__type--name">María López</span><span className="how-demo__type-cover how-demo__type-cover--name" /><span className="how-demo__caret" /></span>
      </label>
      <label className="how-demo__field">
        <span className="how-demo__field-label"><Mail size={13} /> Correo</span>
        <span className="how-demo__field-input"><span className="how-demo__type how-demo__type--email">maria@correo.com</span><span className="how-demo__type-cover how-demo__type-cover--email" /><span className="how-demo__caret" /></span>
      </label>
      <label className="how-demo__field">
        <span className="how-demo__field-label"><Lock size={13} /> Contraseña</span>
        <span className="how-demo__field-input"><span className="how-demo__type how-demo__type--pass">••••••••</span><span className="how-demo__type-cover how-demo__type-cover--pass" /><span className="how-demo__caret" /></span>
      </label>
      <span className="how-demo__submit"><span className="how-demo__submit-text">Crear cuenta</span></span>
      <span className="how-demo__success" aria-hidden="true">
        <svg className="how-demo__check-svg" viewBox="0 0 52 52">
          <circle className="how-demo__check-ring" cx="26" cy="26" r="24" />
          <circle className="how-demo__check-fill" cx="26" cy="26" r="24" />
          <path className="how-demo__check-mark" d="M15 27l7 7 15-16" />
        </svg>
      </span>
    </div>
  </div>
)

const FlyProduct = ({ product }: { product: Product }) => {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement | null>(null)
  const [delta, setDelta] = useState({ x: 120, y: -30 })
  useEffect(() => {
    const measure = () => {
      const node = ref.current
      if (!node) return
      const cart = node.parentElement?.querySelector('.how-demo__cart')
      const from = node.getBoundingClientRect()
      const to = cart?.getBoundingClientRect()
      if (to) {
        setDelta({
          x: to.left + to.width / 2 - (from.left + from.width / 2),
          y: to.top + to.height / 2 - (from.top + from.height / 2),
        })
      }
    }
    measure()
    const timer = window.setTimeout(measure, 60)
    window.addEventListener('resize', measure)
    return () => { window.clearTimeout(timer); window.removeEventListener('resize', measure) }
  }, [])
  return (
    <motion.span
      ref={ref}
      className="how-demo__fly-product"
      aria-hidden="true"
      initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
      animate={reduce
        ? { x: 0, y: 0, scale: 1, opacity: 1 }
        : { x: [0, delta.x * 0.4, delta.x], y: [0, delta.y - 26, delta.y], scale: [1, 0.55, 0.4], opacity: [1, 1, 0.85] }}
      transition={reduce
        ? { duration: 0 }
        : { duration: 0.85, ease: [0.2, 0.8, 0.2, 1], times: [0, 0.55, 1], repeat: Infinity, repeatDelay: 3.75 }}
    >
      <ProductImage product={product} />
    </motion.span>
  )
}

const SearchDemoCart = ({ reduce }: { reduce: boolean }) => {
  const [count, setCount] = useState(reduce ? 1 : 0)
  useEffect(() => {
    if (reduce) { setCount(1); return }
    let cancelled = false
    let timers: number[] = []
    const loop = () => {
      setCount(0)
      timers.push(window.setTimeout(() => { if (!cancelled) setCount(1) }, 4.6 * 1000 * 0.72))
      timers.push(window.setTimeout(() => { if (!cancelled) { setCount(0); loop() } }, 4.6 * 1000))
    }
    loop()
    return () => { cancelled = true; timers.forEach((t) => window.clearTimeout(t)) }
  }, [reduce])
  return <RollingNumber value={count} className="how-demo__cart-num-live" />
}

const HowDemoBuscar = ({ reduce }: { reduce: boolean }) => (
  <div className={`how-demo how-demo--search${reduce ? ' is-final' : ''}`} aria-hidden="true">
    <div className="how-demo__search-shell">
      <div className="how-demo__searchbar">
        <Search size={16} />
        <span className="how-demo__search-text"><span className="how-demo__type how-demo__type--query">audífonos</span><span className="how-demo__type-cover how-demo__type-cover--query" /><span className="how-demo__caret" /></span>
      </div>
      <div className="how-demo__results">
        {SEARCH_PRODUCTS.map((product, index) => (
          <div className={`how-demo__result how-demo__result--${index + 1}`} key={product.id}>
            <span className="how-demo__result-img">
              <ProductImage product={product} />
            </span>
            <span className="how-demo__result-meta">
              <span className="how-demo__result-name">{product.nombre.slice(0, 28)}</span>
              <span className="how-demo__result-price">{formatMoney(product.precio ?? 0)}</span>
            </span>
            {index === 0 && <span className="how-demo__heart"><Heart size={14} /></span>}
          </div>
        ))}
      </div>
      <span className="how-demo__cart">
        <ShoppingBag size={22} strokeWidth={2} />
        <span className="how-demo__cart-count"><SearchDemoCart reduce={reduce} /></span>
        <span className="how-demo__cart-ripple" aria-hidden="true" />
        <span className="how-demo__cart-toast" aria-hidden="true">
          Agregado · {formatMoney(SEARCH_PRODUCTS[0]?.precio ?? 549.99)}
        </span>
      </span>
      {!reduce && SEARCH_PRODUCTS[0] && <FlyProduct product={SEARCH_PRODUCTS[0]} />}
    </div>
  </div>
)

const TRACK_STEPS = [
  { icon: Check, label: 'Confirmado' },
  { icon: Package, label: 'Preparando' },
  { icon: Truck, label: 'Listo' },
  { icon: Home, label: 'Entregado' },
]

const HowDemoPedido = ({ reduce }: { reduce: boolean }) => (
  <div className={`how-demo how-demo--track${reduce ? ' is-final' : ''}`} aria-hidden="true">
    <div className="how-demo__track-shell">
      <span className="how-demo__order-chip">Pedido IVO-2026-000123</span>
      <div className="how-demo__track-area">
        <div className="how-demo__timeline">
          <span className="how-demo__timeline-base" />
          <span className="how-demo__timeline-fill" />
          {TRACK_STEPS.map((step, index) => {
            const Icon = step.icon
            return (
              <span className={`how-demo__node how-demo__node--${index + 1}`} key={step.label}>
                <span className="how-demo__node-dot">
                  <span className="how-demo__node-fill" />
                  <Icon size={16} strokeWidth={2.2} />
                </span>
                <span className="how-demo__node-label">{step.label}</span>
              </span>
            )
          })}
          <span className="how-demo__box-mover">
            <IsoMiniBox size={40} h={0.7} tone="base" />
            <span className="how-demo__box-check" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>
          </span>
        </div>
      </div>
    </div>
  </div>
)

const HOW_DEMOS: Record<Paso['demo'], (reduce: boolean) => ReactNode> = {
  cuenta: (reduce) => <HowDemoCuenta reduce={reduce} />,
  buscar: (reduce) => <HowDemoBuscar reduce={reduce} />,
  pedido: (reduce) => <HowDemoPedido reduce={reduce} />,
}

const HOW_LABELS: Record<Paso['demo'], string> = {
  cuenta: 'Demostración: crear una cuenta completando nombre, correo y contraseña',
  buscar: 'Demostración: buscar audífonos, ver resultados y agregar uno al carrito',
  pedido: 'Demostración: seguir un pedido desde confirmado hasta entregado',
}

const HowItWorksSection = ({ reduce }: { reduce: boolean | null }) => {
  const sectionRef = useRef<HTMLElement | null>(null)
  const gridRef = useRef<HTMLOListElement | null>(null)
  const inView = useInView(sectionRef, { amount: 0.2, once: true })
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (!inView) return
    const grid = gridRef.current
    if (!grid) return
    const update = () => {
      const hidden = document.hidden
      const rect = grid.getBoundingClientRect()
      const offscreen = rect.bottom < 0 || rect.top > window.innerHeight
      setPaused(hidden || offscreen)
    }
    update()
    const onVis = () => update()
    const onScroll = () => update()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [inView])

  const onCardMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
  }

  return (
    <section className="landing-steps" id="como-funciona" aria-labelledby="landing-steps-title" ref={sectionRef}>
      <div className="landing__wrap">
        <Reveal className="landing-section__head">
          <p className="landing-eyebrow">Cómo funciona</p>
          <h2 className="landing-section__title" id="landing-steps-title">
            Tres pasos y ya está
          </h2>
        </Reveal>
        <div className={`landing-steps__stage${inView ? ' is-inview' : ''}${paused || reduce ? ' is-paused' : ''}`}>
          <svg className="landing-steps__connector" viewBox="0 0 1200 24" preserveAspectRatio="none" aria-hidden="true">
            <line className="landing-steps__connector-base" x1="16.66%" y1="12" x2="83.33%" y2="12" />
            <line className="landing-steps__connector-fill" x1="16.66%" y1="12" x2="83.33%" y2="12" pathLength="1" />
            <circle className="landing-steps__connector-dot" cx="16.66%" cy="12" r="4" />
          </svg>
          <ol ref={gridRef} className="landing-steps__grid">
            {PASOS.map((paso, index) => (
              <li
                className={`landing-step${inView || reduce ? ' is-inview' : ''}`}
                key={paso.titulo}
                style={reduce ? undefined : { transitionDelay: `${index * 80}ms` }}
                onPointerMove={onCardMove}
              >
                <div
                  className="landing-step__scenario"
                  role="img"
                  aria-label={HOW_LABELS[paso.demo]}
                >
                  <span className="landing-step__ghost" aria-hidden="true">0{index + 1}</span>
                  <div className="landing-step__demo">{HOW_DEMOS[paso.demo](Boolean(reduce))}</div>
                </div>
                <div className="landing-step__body">
                  <span className="landing-step__number">0{index + 1} · Paso</span>
                  <h3>{paso.titulo}</h3>
                  <p>{paso.texto}</p>
                </div>
              </li>
            ))}
          </ol>
          <span className="landing-steps__connector-mobile" aria-hidden="true"><i /></span>
        </div>
      </div>
    </section>
  )
}

/**
 * Portada pública. Vive siempre en tema oscuro: el contenedor
 * aplica el propio token `.dark`, sin depender de la preferencia guardada ni
 * del tema del resto de la aplicación.
 */
export const LandingPage = () => {
  const reduce = useReducedMotion()
  const landingRef = useRef<HTMLDivElement | null>(null)
  const bentoRef = useRef<HTMLUListElement | null>(null)
  const [bentoPaused, setBentoPaused] = useState(false)

  // El tono se aplica al nodo raíz sin provocar un render de la portada.
  const onToneChange = useCallback((next: string) => {
    if (landingRef.current) landingRef.current.dataset.tone = next
  }, [])

  const irASeccion = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth', block: 'start',
    })
  }

  // El bento se pausa en scroll fuera de pantalla y en pantalla invisible.
  useEffect(() => {
    const grid = bentoRef.current
    if (!grid) return
    const update = () => {
      const hidden = document.hidden
      const rect = grid.getBoundingClientRect()
      const offscreen = rect.bottom < 0 || rect.top > window.innerHeight
      setBentoPaused(hidden || offscreen)
    }
    update()
    const onVis = () => update()
    const onScroll = () => update()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const departamentos = useMemo(() => {
    const publicados = realProducts.filter((product) =>
      product.publicado !== false && !product.archivado)
    const conteo = new Map<string, number>()
    const estrella = new Map<string, Product>()
    for (const product of publicados) {
      conteo.set(product.categoria, (conteo.get(product.categoria) ?? 0) + 1)
      if (localImageFor(product.id) && !estrella.has(product.categoria)) {
        estrella.set(product.categoria, product)
      }
    }
    const visibles = DEFAULT_CATEGORIES
      .map((nombre) => ({
        nombre, total: conteo.get(nombre) ?? 0,
        icon: CATEGORY_ICONS[nombre] ?? Boxes,
        estrella: estrella.get(nombre),
      }))
      .filter((item) => item.total >= 4)
    const otros = [...conteo.entries()]
      .filter(([nombre, total]) => total >= 4 && !DEFAULT_CATEGORIES.includes(nombre))
      .map(([nombre, total]) => ({
        nombre, total, icon: Sparkles, estrella: undefined as Product | undefined,
      }))
    return [...visibles, ...otros]
  }, [])

  const cierre = useMemo(() => {
    const producto = PRODUCT_BY_ID.get('dj-106')
    return producto && localImageFor(producto.id) ? producto : undefined
  }, [])

  const onBentoMove = (event: PointerEvent<HTMLUListElement>) => {
    if (event.pointerType !== 'mouse' || !bentoRef.current) return
    const rect = bentoRef.current.getBoundingClientRect()
    bentoRef.current.style.setProperty('--bento-x', `${event.clientX - rect.left}px`)
    bentoRef.current.style.setProperty('--bento-y', `${event.clientY - rect.top}px`)
  }

  return (
    <div ref={landingRef} className="landing dark" data-tone="accesorios">
      <LivingBackground />
      <LandingNav />

      <main>
        <motion.section
          className="landing-hero"
          aria-labelledby="landing-hero-title"
          variants={reduce ? undefined : cinematicVariants}
          initial={reduce ? undefined : 'hidden'}
          animate={reduce ? undefined : 'show'}
        >
          <HeroScene onToneChange={onToneChange} />
          <div className="landing__wrap landing-hero__inner">
            <div className="landing-hero__copy">
              <motion.p className="landing-eyebrow" variants={cinematicTitle}>
                {BRAND.name} · hecho para ti
              </motion.p>
              <motion.h1
                id="landing-hero-title"
                className="landing-hero__title"
                variants={cinematicTitle}
              >
                Lo que te gusta,<br />más cerca que nunca.
              </motion.h1>
              <motion.p className="landing-hero__lead" variants={cinematicCopy}>
                Encuentra lo que necesitas, compra en unos pasos y sigue tu pedido
                sin perder detalle. Todo en un mismo lugar.
              </motion.p>
              <motion.div className="landing-hero__actions" variants={cinematicCopy}>
                <Link className="btn btn--primary landing-cta landing-cta--large" to="/cuenta/registro">
                  Crear cuenta <ArrowRight size={18} strokeWidth={1.8} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  className="landing-hero__secondary"
                  onClick={() => irASeccion('escaparate')}
                >
                  Descubrir la tienda <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </motion.div>
              <motion.p className="landing-hero__hint" variants={cinematicCopy}>
                ¿Ya tienes cuenta? <Link to="/cuenta/ingresar">Ingresa aquí</Link>
              </motion.p>
            </div>
          </div>
          <div className="landing__wrap landing-hero__scroll" aria-hidden="true">
            <span>Desliza para explorar</span>
          </div>
        </motion.section>

        <Showcase reduce={reduce} />

        <section className="landing-bento landing__wrap" aria-labelledby="landing-bento-title">
          <Reveal className="landing-section__head">
            <p className="landing-eyebrow">Por qué {BRAND.name}</p>
            <h2 className="landing-section__title" id="landing-bento-title">
              Pequeños detalles, gran diferencia
            </h2>
          </Reveal>
          <motion.ul
            ref={bentoRef}
            className={`landing-bento__surface${bentoPaused || reduce ? ' is-paused' : ''}`}
            onPointerMove={onBentoMove}
            initial={reduce ? undefined : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduce ? 0.12 : 0.42, ease: easeOut }}
          >
            {BENEFICIOS.map(({ titulo, texto, area }) => (
              <li
                key={titulo}
                className={`landing-bento__card landing-bento__card--${area}`}
              >
                <BentoVisual area={area} />
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </motion.ul>
        </section>

        <HowItWorksSection reduce={Boolean(reduce)} />

        <section className="landing-departments landing__wrap" id="departamentos" aria-labelledby="landing-departments-title">
          <Reveal className="landing-section__head">
            <p className="landing-eyebrow">Departamentos</p>
            <h2 className="landing-section__title" id="landing-departments-title">
              Explora a tu manera
            </h2>
          </Reveal>
          <Reveal className="landing-departments__track" as="ul">
            {departamentos.map(({ nombre, total, icon: Icon, estrella }) => (
              <li key={nombre}>
                <Link className="landing-department" to="/cuenta/registro">
                  <span className="landing-department__stage">
                    {estrella
                      ? <ProductImage product={estrella} />
                      : <Icon size={44} strokeWidth={1.4} aria-hidden="true" />}
                  </span>
                  <span className="landing-department__name">{nombre}</span>
                  <span className="landing-department__count">
                    {total} {pluralize(total, 'producto', 'productos')}
                  </span>
                </Link>
              </li>
            ))}
          </Reveal>
        </section>

        <section className="landing-close" aria-labelledby="landing-close-title">
          {cierre && (
            <span className="landing-close__float" aria-hidden="true">
              <img
                src={localImageFor(cierre.id)?.src}
                alt=""
                loading="eager"
                decoding="sync"
              />
            </span>
          )}
          <Reveal className="landing__wrap landing-close__inner">
            <p className="landing-eyebrow">Empieza hoy</p>
            <h2 className="landing-close__title" id="landing-close-title">
              Tu próxima compra empieza aquí.
            </h2>
            <p className="landing-close__text">
              Crea tu cuenta para acceder a la tienda, guardar tus datos y revisar tus pedidos.
            </p>
            <div className="landing-close__actions">
              <Link className="btn btn--primary landing-cta landing-cta--large" to="/cuenta/registro">
                Crear cuenta <ArrowRight size={18} strokeWidth={1.8} aria-hidden="true" />
              </Link>
              <Link className="landing-close__secondary" to="/seguimiento">
                Solo quiero seguir un pedido
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing__wrap landing-footer__inner">
          <span className="landing-brand">
            <span className="landing-brand__mark" aria-hidden="true">{brandInitial()}</span>
            {BRAND.name}
          </span>
          <p>Compra sencilla, pedidos claros.</p>
          <Link to="/seguimiento">Seguir un pedido</Link>
        </div>
      </footer>
    </div>
  )
}

const easeOut = [0.22, 1, 0.36, 1] as const
