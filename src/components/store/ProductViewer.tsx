import { useCallback, useEffect, useRef, useState } from 'react'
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
const MAX_ZOOM = 4
const WHEEL_STEP = 0.0015
const DOUBLE_ZOOM = 2.5

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

interface Pan { x: number; y: number }

/** Visor de producto con zoom/pan correctos (origen central, clamp, focal). */
export const ProductViewer = ({ product, view, layoutId }: Props) => {
  const [open, setOpen] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState<Pan>({ x: 0, y: 0 })
  const [maxZoom, setMaxZoom] = useState(MAX_ZOOM)
  const reduce = useReducedMotion()

  const stageRef = useRef<HTMLDivElement | null>(null)
  const innerRef = useRef<HTMLDivElement | null>(null)
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)
  const zoomRef = useRef(zoom)
  const panRef = useRef(pan)
  const baseRef = useRef({ w: 0, h: 0 })

  useEffect(() => { zoomRef.current = zoom }, [zoom])
  useEffect(() => { panRef.current = pan }, [pan])

  const close = useCallback(() => { setOpen(false); setZoom(1); setPan({ x: 0, y: 0 }) }, [])

  const measureBase = useCallback(() => {
    const inner = innerRef.current
    if (!inner) return
    const art = inner.querySelector<HTMLElement>('img, svg, canvas') ?? inner
    const rect = art.getBoundingClientRect()
    const z = zoomRef.current || 1
    const w = rect.width / z
    const h = rect.height / z
    if (w > 0 && h > 0) baseRef.current = { w, h }
    // No superar tamaño natural × devicePixelRatio.
    const img = inner.querySelector('img')
    const dpr = window.devicePixelRatio || 1
    let cap = MAX_ZOOM
    if (img && img.naturalWidth > 0 && baseRef.current.w > 0) {
      cap = clamp((img.naturalWidth * dpr) / baseRef.current.w, MIN_ZOOM, MAX_ZOOM)
    }
    setMaxZoom(cap)
  }, [])

  const clampPanFor = useCallback((panNext: Pan, z: number): Pan => {
    const stage = stageRef.current
    const base = baseRef.current
    if (!stage) return panNext
    const cw = stage.clientWidth
    const ch = stage.clientHeight
    const maxPanX = Math.max(0, (base.w * z - cw) / 2)
    const maxPanY = Math.max(0, (base.h * z - ch) / 2)
    return { x: clamp(panNext.x, -maxPanX, maxPanX), y: clamp(panNext.y, -maxPanY, maxPanY) }
  }, [])

  const applyZoom = useCallback((nextZoomRaw: number, focal?: { x: number; y: number }) => {
    const z = clamp(nextZoomRaw, MIN_ZOOM, maxZoom)
    const prevZoom = zoomRef.current
    const stage = stageRef.current
    setZoom(z)
    if (z === 1) { setPan({ x: 0, y: 0 }); return }
    if (focal && stage && prevZoom > 0) {
      const rect = stage.getBoundingClientRect()
      const cw = rect.width
      const ch = rect.height
      const px = focal.x - rect.left
      const py = focal.y - rect.top
      const prev = panRef.current
      const cx = cw / 2
      const cy = ch / 2
      // pan' = pan - (p - c) * (z'/z - 1); p relativo al centro.
      const p = { x: px - cx - prev.x, y: py - cy - prev.y }
      const factor = z / prevZoom - 1
      const nextPan = { x: prev.x - p.x * factor, y: prev.y - p.y * factor }
      setPan(clampPanFor(nextPan, z))
    } else {
      setPan((prev) => clampPanFor(prev, z))
    }
  }, [maxZoom, clampPanFor])

  const zoomIn = useCallback(() => applyZoom(zoomRef.current * 1.25), [applyZoom])
  const zoomOut = useCallback(() => applyZoom(zoomRef.current / 1.25), [applyZoom])
  const resetZoom = useCallback(() => { setZoom(1); setPan({ x: 0, y: 0 }) }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomIn() }
      else if (e.key === '-') { e.preventDefault(); zoomOut() }
      else if (e.key === '0') { e.preventDefault(); resetZoom() }
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        const step = 24
        const dx = e.key === 'ArrowLeft' ? step : e.key === 'ArrowRight' ? -step : 0
        const dy = e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0
        setPan((prev) => clampPanFor({ x: prev.x + dx, y: prev.y + dy }, zoomRef.current))
      }
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [open, close, zoomIn, zoomOut, resetZoom, clampPanFor])

  // ResizeObserver + remedición al cambiar de foto / abrir.
  useEffect(() => {
    if (!open) return
    measureBase()
    const stage = stageRef.current
    if (!stage) return
    const ro = new ResizeObserver(() => { measureBase(); setPan((p) => clampPanFor(p, zoomRef.current)) })
    ro.observe(stage)
    if (innerRef.current) ro.observe(innerRef.current)
    return () => ro.disconnect()
  }, [open, view, product.id, measureBase, clampPanFor])

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault()
    const factor = 1 + (e.deltaY < 0 ? WHEEL_STEP : -WHEEL_STEP) * Math.min(8, Math.abs(e.deltaY))
    applyZoom(zoomRef.current * factor, { x: e.clientX, y: e.clientY })
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    setPan(clampPanFor({ x: d.px + (e.clientX - d.x), y: d.py + (e.clientY - d.y) }, zoom))
  }
  const onPointerUp = () => { drag.current = null }

  return (
    <>
      <button
        type="button"
        className="product-viewer__trigger"
        onClick={() => { setOpen(true); setZoom(1); setPan({ x: 0, y: 0 }) }}
        aria-label={`Ampliar imagen de ${product.nombre}`}
      >
        <ProductArt product={product} view={view} size="100%" layoutId={layoutId} />
        <span className="product-viewer__hint t-min">Ampliar</span>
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
            <motion.div
              ref={stageRef}
              className="product-viewer__stage"
              onClick={(e) => e.stopPropagation()}
              onWheel={onWheel}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onDoubleClick={(e) => { if (zoom === 1) applyZoom(DOUBLE_ZOOM, { x: e.clientX, y: e.clientY }); else resetZoom() }}
              initial={reduce ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <div
                ref={innerRef}
                className="product-viewer__canvas"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transformOrigin: '50% 50%',
                  cursor: zoom > 1 ? 'grab' : 'zoom-in',
                }}
              >
                <ProductArt product={product} view={view} size="min(78vw, 78vh)" />
              </div>
            </motion.div>

            <div className="product-viewer__toolbar" onClick={(e) => e.stopPropagation()}>
              <span className="t-min t-muted">{Math.round(zoom * 100)}%</span>
              <button type="button" className="icon-btn" aria-label="Reducir zoom" onClick={zoomOut} disabled={zoom <= MIN_ZOOM}><Minus size={18} strokeWidth={1.5} /></button>
              <button type="button" className="icon-btn" aria-label="Aumentar zoom" onClick={zoomIn} disabled={zoom >= maxZoom}><Plus size={18} strokeWidth={1.5} /></button>
              <button type="button" className="icon-btn" aria-label="Restablecer zoom" onClick={resetZoom}><span className="t-min">1:1</span></button>
              <button type="button" className="icon-btn" aria-label="Cerrar visor" onClick={close}><X size={18} strokeWidth={1.5} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
