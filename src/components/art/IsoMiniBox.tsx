import { box, boxFaces, polygon, toneFill } from './iso'
import type { Tone } from './iso'

interface Props {
  size?: number
  w?: number
  d?: number
  h?: number
  tone?: Tone
  /** Caja abierta: la tapa se desplaza hacia arriba (estado final). */
  open?: boolean
  className?: string
}

/** Caja isométrica pequeña con proyección 2:1 compartida (origen centrado). */
export const IsoMiniBox = ({
  size = 44, w = 1, d = 1, h = 0.8, tone = 'base', open = false, className = '',
}: Props) => {
  const part = box(0, 0, 0, w, d, h, tone)
  const faces = boxFaces(part)
  const pts = [...faces.top, ...faces.left, ...faces.right]
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const pad = 2
  const minX = Math.min(...xs) - pad
  const minY = Math.min(...ys) - pad
  const width = Math.max(...xs) - Math.min(...xs) + pad * 2
  const height = Math.max(...ys) - Math.min(...ys) + pad * 2

  return (
    <svg
      className={`iso-mini-box${open ? ' is-open' : ''} ${className}`.trim()}
      width={size}
      height={size * (height / width)}
      viewBox={`${minX.toFixed(2)} ${minY.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)}`}
      aria-hidden="true"
    >
      <polygon className="iso-left" points={polygon(faces.left)} fill={toneFill(tone, 'left')} stroke="var(--box-edge)" strokeWidth="0.6" />
      <polygon className="iso-right" points={polygon(faces.right)} fill={toneFill(tone, 'right')} stroke="var(--box-edge)" strokeWidth="0.6" />
      <polygon
        className="iso-top"
        points={polygon(faces.top)}
        fill={toneFill(tone, 'top')}
        stroke="var(--box-edge)"
        strokeWidth="0.6"
      />
    </svg>
  )
}
