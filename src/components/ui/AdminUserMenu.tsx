import { ChevronDown, LogOut, Moon, Shield, Store, Sun } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useTheme } from '../../app/providers/theme-provider'

interface MenuUser { name?: string; role?: string; username?: string }

interface Props {
  user: MenuUser | null
  onLogout: () => void
  onNavigate?: () => void
  triggerClassName?: string
  /** Nombre accesible del disparador. */
  label?: string
}

const ROLE_TONE: Record<string, string> = {
  Administrador: 'var(--primary-text)',
  Operador: 'var(--clay-text)',
  Catalogador: 'var(--tan-strong)',
}

const initials = (name?: string): string =>
  (name ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || '?'

const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])'

const useMobile = (): boolean => {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const q = window.matchMedia('(max-width: 767px)')
    const sync = () => setMobile(q.matches)
    q.addEventListener('change', sync)
    return () => q.removeEventListener('change', sync)
  }, [])
  return mobile
}

/** Menú de sesión del personal: superficie opaca, portal, foco, roles reales. */
export const AdminUserMenu = ({ user, onLogout, onNavigate, triggerClassName = '', label = 'Menú de usuario' }: Props) => {
  const reduce = useReducedMotion()
  const mobile = useMobile()
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null)

  const close = useCallback(() => setOpen(false), [])

  const name = user?.name?.trim() || user?.username || 'Usuario'
  const role = user?.role ?? ''
  const showRoleChip = Boolean(role) && role !== name
  const secondary = !showRoleChip && user?.username ? `@${user.username}` : null

  const place = useCallback(() => {
    const t = triggerRef.current?.getBoundingClientRect()
    if (!t) return
    const width = 288
    let left = t.right - width
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
    let top = t.bottom + 8
    const estHeight = 320
    if (top + estHeight > window.innerHeight - 8) top = Math.max(8, t.top - estHeight - 8)
    setPos({ top, left, width })
  }, [])

  useEffect(() => {
    if (!open || mobile) return
    place()
    const onResize = () => place()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, { passive: true })
    return () => { window.removeEventListener('resize', onResize); window.removeEventListener('scroll', onResize) }
  }, [open, mobile, place])

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const timer = window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus(), reduce ? 0 : 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); triggerRef.current?.focus(); return }
      if (e.key !== 'Tab' || !panelRef.current) return
      const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (nodes.length === 0) return
      const first = nodes[0]!; const last = nodes[nodes.length - 1]!
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    const onDoc = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node)) close()
    }
    const onArrow = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !panelRef.current) return
      e.preventDefault()
      const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (nodes.length === 0) return
      const idx = nodes.indexOf(document.activeElement as HTMLElement)
      const next = e.key === 'ArrowDown' ? (idx + 1) % nodes.length : (idx - 1 + nodes.length) % nodes.length
      nodes[next]?.focus()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('keydown', onArrow)
    document.addEventListener('mousedown', onDoc)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('keydown', onArrow)
      document.removeEventListener('mousedown', onDoc)
      prev?.focus?.()
    }
  }, [open, close, reduce])

  const items: Array<{ key: string; label: string; icon: typeof Store; action?: () => void; to?: string; destructive?: boolean }> = [
    { key: 'store', label: 'Ir a la tienda', icon: Store, to: '/inicio' },
    { key: 'theme', label: theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro', icon: theme === 'dark' ? Sun : Moon, action: toggleTheme },
  ]

  const renderItems = (closeOnSelect: () => void): ReactNode => (
    <>
      {items.map((item) => {
        const Icon = item.icon
        if (item.to) {
          return (
            <Link key={item.key} role="menuitem" className="admin-user__item" to={item.to} onClick={() => { closeOnSelect(); onNavigate?.() }}>
              <Icon size={17} strokeWidth={1.6} aria-hidden="true" /> {item.label}
            </Link>
          )
        }
        return (
          <button key={item.key} type="button" role="menuitem" className="admin-user__item" onClick={() => { item.action?.(); closeOnSelect() }}>
            <Icon size={17} strokeWidth={1.6} aria-hidden="true" /> {item.label}
          </button>
        )
      })}
      <div className="hairline-top" role="separator" />
      <button type="button" role="menuitem" className="admin-user__item admin-user__logout" onClick={() => { close(); onLogout(); onNavigate?.() }}>
        <LogOut size={17} strokeWidth={1.6} aria-hidden="true" /> Cerrar sesión
      </button>
    </>
  )

  const trigger = (
    <button
      ref={triggerRef}
      type="button"
      className={`admin-user__button ${triggerClassName}`.trim()}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-label={label}
      onClick={() => setOpen((v) => !v)}
    >
      <span className="avatar">{initials(name)}</span>
      <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" className="admin-user__chevron" />
    </button>
  )

  const overlay = (
    <AnimatePresence>
      {open && (
        <>
          {mobile && <motion.div className="admin-user__backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />}
          <motion.div
            ref={panelRef}
            className={`admin-user__menu ${mobile ? 'admin-user__menu--sheet' : ''}`.trim()}
            role="menu"
            aria-label="Sesión activa"
            style={mobile || !pos ? undefined : { top: pos.top, left: pos.left, width: pos.width }}
            initial={reduce ? { opacity: 0 } : mobile ? { y: '100%' } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={reduce ? { opacity: 1 } : mobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : mobile ? { y: '100%' } : { opacity: 0, scale: 0.96, y: -4 }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
          >
            {mobile && <div className="admin-user__grip" aria-hidden="true" />}
            <div className="admin-user__head">
              <span className="avatar avatar--lg">{initials(name)}</span>
              <div className="admin-user__identity">
                <p className="t-mid admin-user__name">{name}</p>
                {secondary && <p className="t-caption t-muted admin-user__sub">{secondary}</p>}
                {showRoleChip && (
                  <span className="admin-user__role" style={{ color: ROLE_TONE[role] ?? 'var(--text-2)' }}>
                    <Shield size={11} strokeWidth={2} aria-hidden="true" /> {role}
                  </span>
                )}
              </div>
            </div>
            <div className="hairline-top" role="separator" />
            {renderItems(close)}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )

  return (
    <div className="admin-user">
      {trigger}
      {typeof document !== 'undefined' ? createPortal(overlay, document.body) : null}
    </div>
  )
}
