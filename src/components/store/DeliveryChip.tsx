import { Check, ChevronDown, MapPin } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

export interface DeliveryZone {
  nombre: string
  tarifa: number
}

interface Props {
  zonas: DeliveryZone[]
  value: string
  onChange: (zona: string) => void
  /** Bloque «Retiro sin costo» con dirección real (settings). */
  retiro?: string | null
  /** Nota de entrega real (settings). */
  deliveryNote?: string | null
  className?: string
}

const formatTarifa = (n: number): string => (n > 0 ? `USD ${n.toFixed(2)}` : 'Gratis')

/**
 * Chip «Entrega» 40px que abre un popover anclado (bottom-start, 320px) con
 * las zonas y un bloque «Retiro sin costo». Una sola fuente de datos.
 */
export const DeliveryChip = ({
  zonas, value, onChange, retiro, deliveryNote, className = '',
}: Props) => {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    const onDoc = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { close(); triggerRef.current?.focus() }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    const panel = panelRef.current
    if (panel) {
      panel.style.left = '0px'
      panel.style.right = 'auto'
      const rect = panel.getBoundingClientRect()
      const overflowRight = rect.right - (window.innerWidth - 8)
      if (overflowRight > 0) {
        panel.style.left = `${-overflowRight}px`
      }
      const overflowLeft = 8 - rect.left
      if (overflowLeft > 0) panel.style.left = `${overflowLeft}px`
    }
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  const selected = zonas.find((z) => z.nombre === value)?.nombre ?? zonas[0]?.nombre ?? value

  return (
    <div className={`delivery-chip ${open ? 'is-open' : ''} ${className}`.trim()} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="delivery-chip__trigger"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Entrega en ${selected}. Cambiar zona`}
        onClick={() => setOpen((v) => !v)}
      >
        <MapPin size={16} strokeWidth={1.8} aria-hidden="true" />
        <span className="delivery-chip__label">Entrega</span>
        <span className="delivery-chip__city">{selected}</span>
        <ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" className="delivery-chip__chevron" />
      </button>

      {open && (
        <div
          ref={panelRef}
          className="delivery-chip__popover"
          role="dialog"
          aria-label="Elegir zona de entrega"
        >
          <p className="delivery-chip__popover-title">Zona de entrega</p>
          <ul className="delivery-chip__zones">
            {zonas.map((zone) => {
              const active = zone.nombre === selected
              return (
                <li key={zone.nombre}>
                  <label className={`delivery-chip__zone${active ? ' is-active' : ''}`}>
                    <input
                      type="radio"
                      name="delivery-zone"
                      checked={active}
                      onChange={() => { onChange(zone.nombre); close(); triggerRef.current?.focus() }}
                    />
                    <span className="delivery-chip__zone-name">{zone.nombre}</span>
                    <span className="delivery-chip__zone-price">{formatTarifa(zone.tarifa)}</span>
                    {active && <Check size={16} strokeWidth={2.4} className="delivery-chip__zone-check" aria-hidden="true" />}
                  </label>
                </li>
              )
            })}
          </ul>
          <div className="delivery-chip__pickup">
            <strong>Retiro sin costo</strong>
            {retiro ? <p>{retiro}</p> : null}
            {deliveryNote ? <p className="t-muted">{deliveryNote}</p> : null}
          </div>
        </div>
      )}
    </div>
  )
}
