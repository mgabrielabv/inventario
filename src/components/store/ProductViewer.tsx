import { useCallback, useEffect, useRef, useState, type WheelEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Minus, Plus, X } from 'lucide-react'
import { ProductArt, type ArtView } from '../art/ProductArt'
import type { Product } from '../../logic/types'

interface Props {
  product: Product
  view: ArtView
  layoutId?: string
}

const MIN_ZOOM = 1
const MAX_ZOOM = 3
const STEP = 0.25

export const ProductViewer = ({ product, view, layoutId }: Props) => {
  const [open, setOpen] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)
  const reduce = useReducedMotion()

  const close = useCallback(() => { setOpen(false); setZoom(1); setPan({ x: 0, y: 0 }) }, [])
  const zoomIn = useCallback(() => setZoom((z) => Math.min(MAX_ZOOM, +(z + STEP).toFixed(2))), [])
  const zoomOut = useCallback(() => setZoom((z) => { const next = Math.max(MIN_ZOOM, +(z - STEP).toFixed(2)); if (next === 1) setPan({ x: 0, y: 0 }); return next }), [])
  const resetZoom = useCallback(() => { setZoom(1); setPan({ x: 0, y: 0 }) }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === '+' || e.key === '=') zoomIn()
      if (e.key === '-') zoomOut()
      if (e.key === '0') resetZoom()
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [open, close, zoomIn, zoomOut, resetZoom])

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!open) return
    e.preventDefault()
    setZoom((z) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +(z + (e.deltaY < 0 ? STEP : -STEP)).toFixed(2)))
      if (next === 1) setPan({ x: 0, y: 0 })
      return next
    })
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    setPan({ x: d.px + (e.clientX - d.x), y: d.py + (e.clientY - d.y) })
  }
  const onPointerUp = () => { drag.current = null }

  return (
    <>
      <button
        type="button"
        className="product-viewer__trigger"
        onClick={() => setOpen(true)}
        aria-label={`Ampliar imagen de ${product.nombre}`}
      >
        <ProductArt product={product} view={view} size="100%" layoutId={layoutId} />
        <span className="product-viewer__hint t-min">Clic para ampliar</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="product-viewer__overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`Vista ampliada de ${product.nombre}`}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0 }}
            onClick={close}
          >
            <div className="product-viewer__toolbar" onClick={(e) => e.stopPropagation()}>
              <span className="t-min t-muted">{Math.round(zoom * 100)}%</span>
              <button type="button" className="icon-btn" aria-label="Reducir zoom" onClick={zoomOut} disabled={zoom <= MIN_ZOOM}><Minus size={18} strokeWidth={1.5} /></button>
              <button type="button" className="icon-btn" aria-label="Aumentar zoom" onClick={zoomIn} disabled={zoom >= MAX_ZOOM}><Plus size={18} strokeWidth={1.5} /></button>
              <button type="button" className="icon-btn" aria-label="Restablecer zoom" onClick={resetZoom}><span className="t-min">1:1</span></button>
              <button type="button" className="icon-btn" aria-label="Cerrar visor" onClick={close}><X size={18} strokeWidth={1.5} /></button>
            </div>
            <motion.div
              className="product-viewer__stage"
              onClick={(e) => e.stopPropagation()}
              onWheel={onWheel}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              initial={reduce ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <div
                className="product-viewer__canvas"
                style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, cursor: zoom > 1 ? 'grab' : 'zoom-in' }}
                onClick={() => { if (zoom === 1) zoomIn() }}
              >
                <ProductArt product={product} view={view} size="min(78vw, 78vh)" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
