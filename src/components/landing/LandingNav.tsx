import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BRAND, brandInitial } from '../../config/brand'
import { useCustomer } from '../../app/providers/customer-provider'

const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])'

const SECTIONS = [
  { id: 'escaparate', label: 'Escaparate' },
  { id: 'como-funciona', label: 'Cómo funciona' },
  { id: 'departamentos', label: 'Departamentos' },
] as const

const MENU_LINKS = [
  { id: 'escaparate', label: 'Escaparate' },
  { id: 'como-funciona', label: 'Cómo funciona' },
  { id: 'departamentos', label: 'Departamentos' },
] as const

/**
 * Barra de la portada: rejilla de tres columnas compartida con `.landing__wrap`,
 * indicador deslizante en escritorio y hoja a pantalla completa en móvil.
 * La barra es la única fuente de navegación de la portada pública.
 */
export const LandingNav = () => {
  const reduce = useReducedMotion()
  const { isAuthenticated, account } = useCustomer()
  const [active, setActive] = useState<string>('escaparate')
  const [scrolled, setScrolled] = useState(false)
  const [progress, setProgress] = useState(0)
  const [open, setOpen] = useState(false)
  const sheetRef = useRef<HTMLDivElement | null>(null)
  const menuButtonRef = useRef<HTMLButtonElement | null>(null)
  const restoreFocusRef = useRef(true)

  useEffect(() => {
    const ids = SECTIONS.map((section) => section.id)
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible) setActive(visible.target.id)
    }, { rootMargin: '-28% 0px -62% 0px', threshold: [0.05, 0.3, 0.6] })
    for (const id of ids) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const update = () => {
      const top = window.scrollY
      const total = document.documentElement.scrollHeight - window.innerHeight
      setScrolled(top > 8)
      setProgress(total > 0 ? Math.min(1, Math.max(0, top / total)) : 0)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const close = useCallback((restoreFocus = true) => {
    restoreFocusRef.current = restoreFocus
    setOpen(false)
  }, [])

  // Foco atrapado, Escape y bloqueo del scroll de fondo.
  useEffect(() => {
    if (!open) return
    const panel = sheetRef.current
    const previous = document.activeElement as HTMLElement | null
    const fallback = menuButtonRef.current
    restoreFocusRef.current = true

    const body = document.body
    const prior = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
    const gap = window.innerWidth - document.documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (gap > 0) body.style.paddingRight = `${gap}px`

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (nodes.length === 0) return
      const first = nodes[0]!
      const last = nodes[nodes.length - 1]!
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const timer = window.setTimeout(() => {
      panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    }, reduce ? 0 : 60)

    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
      body.style.overflow = prior.overflow
      body.style.paddingRight = prior.paddingRight
      if (restoreFocusRef.current) {
        ;(previous ?? fallback)?.focus()
      }
    }
  }, [open, close, reduce])

  const goTo = (id: string) => {
    close()
    document.getElementById(id)?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const markInactive = () => {
    setActive('')
  }

  return (
    <>
      <motion.header
        className={`landing-nav${scrolled ? ' is-scrolled' : ''}`}
        initial={reduce ? false : { y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: reduce ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="landing__wrap landing-nav__inner">
          <Link
            className="landing-brand"
            to="/"
            aria-label={`${BRAND.name}, inicio`}
            onClick={markInactive}
          >
            <span className="landing-brand__mark" aria-hidden="true">{brandInitial()}</span>
            <span className="landing-brand__name">{BRAND.name}</span>
          </Link>

          <nav className="landing-nav__links" aria-label="Navegación de la portada">
            {SECTIONS.map(({ id, label }) => {
              const isActive = active === id
              return (
                <button
                  key={id}
                  type="button"
                  data-section={id}
                  className={isActive ? 'is-active' : undefined}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => goTo(id)}
                >
                  {isActive && (
                    <motion.span
                      layoutId="landing-nav-pill"
                      className="landing-nav__pill"
                      aria-hidden="true"
                      transition={reduce
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }}
                    />
                  )}
                  <span className="landing-nav__label">{label}</span>
                </button>
              )
            })}
          </nav>

          <div className="landing-nav__actions">
            <Link
              className="landing-nav__login"
              to="/cuenta/ingresar"
              onClick={markInactive}
            >
              {isAuthenticated && account?.nombre ? account.nombre : 'Ingresar'}
            </Link>
            <Link
              className="btn btn--primary landing-nav__cta"
              to={isAuthenticated ? '/inicio' : '/cuenta/registro'}
              onClick={markInactive}
            >
              {isAuthenticated ? 'Ir a la tienda' : 'Crear cuenta'}
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              className="landing-nav__menu"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={open}
              aria-controls="landing-menu"
              onClick={() => (open ? close() : setOpen(true))}
            >
              <span className={`landing-nav__menu-icon${open ? ' is-open' : ''}`} aria-hidden="true">
                {open ? <X size={22} /> : <Menu size={22} />}
              </span>
            </button>
          </div>
        </div>
        <span className="landing-nav__progress" aria-hidden="true">
          <span
            className="landing-nav__progress-fill"
            style={{ transform: `scaleX(${progress})` }}
          />
        </span>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={sheetRef}
            id="landing-menu"
            className="landing-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menú de la portada"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="landing-menu__top">
              <span className="landing-brand" aria-hidden="true">
                <span className="landing-brand__mark">{brandInitial()}</span>
                <span className="landing-brand__name">{BRAND.name}</span>
              </span>
              <button
                type="button"
                className="landing-menu__close"
                aria-label="Cerrar menú"
                onClick={() => close()}
              >
                <X size={22} />
              </button>
            </div>

            <nav className="landing-menu__nav" aria-label="Secciones de la portada">
              {MENU_LINKS.map(({ id, label }, index) => (
                <motion.button
                  key={id}
                  type="button"
                  className="landing-menu__link"
                  onClick={() => goTo(id)}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reduce ? 0 : 0.04 + index * 0.045, duration: 0.24 }}
                >
                  <span className="landing-menu__index">0{index + 1}</span>
                  {label}
                </motion.button>
              ))}
              <motion.div
                className="landing-menu__secondary"
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: reduce ? 0 : 0.18, duration: 0.24 }}
              >
                <Link to="/seguimiento" onClick={() => close()}>Seguir un pedido</Link>
                <Link to="/cuenta/ingresar" onClick={() => close()}>Ingresar</Link>
                <Link to="/ingresar" onClick={() => close()}>Acceso del personal</Link>
              </motion.div>
            </nav>

            <Link
              className="btn btn--primary landing-menu__cta"
              to="/cuenta/registro"
              onClick={() => close()}
            >
              Crear cuenta
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
