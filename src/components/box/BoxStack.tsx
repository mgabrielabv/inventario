import { motion, useReducedMotion } from 'framer-motion'
import { spring } from '../../motion/tokens'

interface Props { size?: number; className?: string; float?: boolean }

type V = [number, number]
interface Faces { top: V[]; left: V[]; right: V[]; minX: number; maxX: number; minY: number; maxY: number }

/** Proyección isométrica 2:1. A = media anchura de un lado en px por unidad. */
const iso = (x: number, y: number, z: number, A: number): V => [
  (x - y) * A,
  (x + y) * (A / 2) - z,
]

const f = (n: number): string => n.toFixed(2)

/** Paralelepípedo de huella cuadrada `s`, altura `h`, base `z0`, centrado en eje. */
const parallelepiped = (s: number, h: number, z0: number, A: number): Faces => {
  const half = s / 2
  const gB = iso(half, -half, z0, A)
  const gC = iso(half, half, z0, A)
  const gD = iso(-half, half, z0, A)
  const tA = iso(-half, -half, z0 + h, A)
  const tB = iso(half, -half, z0 + h, A)
  const tC = iso(half, half, z0 + h, A)
  const tD = iso(-half, half, z0 + h, A)
  const top = [tA, tB, tC, tD]
  const left = [gD, gC, tC, tD] // plano y = +s/2
  const right = [gB, gC, tC, tB] // plano x = +s/2
  const all = [...top, ...left, ...right]
  return {
    top, left, right,
    minX: Math.min(...all.map((p) => p[0])),
    maxX: Math.max(...all.map((p) => p[0])),
    minY: Math.min(...all.map((p) => p[1])),
    maxY: Math.max(...all.map((p) => p[1])),
  }
}

const points = (pts: V[]): string => pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' ')

const polyPath = (pts: V[]): string => `M${points(pts).replaceAll(',', ' ')}Z`

const A_UNIT = 46 // media anchura en pantalla por unidad

/** Pila 3D isométrica paramétrica, eje compartido, cinta proyectada, etiqueta. */
export const BoxStack = ({ size = 360, className = '', float = true }: Props) => {
  const reduce = useReducedMotion()
  const A = A_UNIT

  // Tres cajas decrecientes (100/80/62 %), alturas proporcionales, apiladas z.
  const sizes = [1, 0.8, 0.62]
  const heights = sizes.map((s) => s * 0.42)
  const boxes: Faces[] = []
  let z = 0
  for (let i = 0; i < sizes.length; i += 1) {
    boxes.push(parallelepiped(sizes[i]!, heights[i]!, z, A))
    z += heights[i]!
  }

  const all = boxes.flatMap((b) => [...b.top, ...b.left, ...b.right])
  const pad = 16
  const minX = Math.min(...all.map((p) => p[0])) - pad
  const maxX = Math.max(...all.map((p) => p[0])) + pad
  const minY = Math.min(...all.map((p) => p[1])) - pad
  const maxY = Math.max(...all.map((p) => p[1])) + pad
  // centrado en eje X=0
  const halfW = Math.max(Math.abs(minX), Math.abs(maxX))
  const viewBox = `${f(-halfW)} ${f(minY)} ${f(halfW * 2)} ${f(maxY - minY)}`

  const shadowRx = 1.15 * sizes[0]! * A
  const shadowCy = maxY - pad / 2

  // Cinta en la caja superior, dentro de la proyección.
  const topBox = boxes[boxes.length - 1]!
  const sTop = sizes[sizes.length - 1]!
  const zTop = topBox.top[0]![1] // no usamos; recalculamos
  void zTop
  const halfT = sTop / 2
  const t = sTop * 0.16
  const z0Top = topBox.left[1]![1] // no usamos
  void z0Top
  // z base de la tapa superior
  const zTapeBase = topBox.left[1]![1] // placeholder no usado
  void zTapeBase
  // calcular z de la tapa desde geometría: tC - ... no; usamos z acumulado
  const zAccTop = z - heights[heights.length - 1]!
  const zTopFace = zAccTop + heights[heights.length - 1]!
  const tapeTop = [
    iso(-t / 2, -halfT, zTopFace, A),
    iso(t / 2, -halfT, zTopFace, A),
    iso(t / 2, halfT, zTopFace, A),
    iso(-t / 2, halfT, zTopFace, A),
  ]
  // cinta baja por la cara izquierda (y = +s/2)
  const tapeLeft = [
    iso(-t / 2, halfT, zAccTop, A),
    iso(t / 2, halfT, zAccTop, A),
    iso(t / 2, halfT, zTopFace, A),
    iso(-t / 2, halfT, zTopFace, A),
  ]
  // etiqueta en la cara derecha (x = +s/2) del top
  const labL = halfT * 0.5
  const labZ0 = zAccTop + heights[heights.length - 1]! * 0.34
  const labZ1 = zAccTop + heights[heights.length - 1]! * 0.72
  const labelFace = [
    iso(halfT, -labL, labZ1, A),
    iso(halfT, labL, labZ1, A),
    iso(halfT, labL, labZ0, A),
    iso(halfT, -labL, labZ0, A),
  ]

  return (
    <motion.div
      className={`box-stack ${className}`.trim()}
      style={{ width: size, maxWidth: '100%', height: 'auto' }}
      animate={float && !reduce ? { y: [0, -4, 0] } : undefined}
      transition={reduce ? undefined : { duration: 5, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg viewBox={viewBox} width="100%" height="100%" role="img" aria-label="Cajas apiladas" style={{ width: '100%', height: 'auto' }}>
        {/* sombra de contacto centrada en X=0 */}
        <motion.ellipse
          className="box-stack__shadow"
          cx="0" cy={f(shadowCy)}
          rx={f(shadowRx)} ry={f(shadowRx / 2)}
          fill="var(--box-shadow)" opacity="0.35"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 0.35 }}
          transition={{ ...spring.soft, delay: reduce ? 0 : 0.3 }}
        />
        <ellipse cx="0" cy={f(shadowCy + 1)} rx={f(shadowRx * 0.9)} ry={f(shadowRx / 2.4)} fill="var(--box-shadow)" opacity="0.12" />

        {boxes.map((box, index) => (
          <motion.g
            key={index}
            className={`box-stack__box box-stack__box--${index}`}
            initial={reduce ? false : { y: 26, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ ...spring.settle, delay: reduce ? 0 : index * 0.12 }}
            stroke="var(--box-edge)" strokeWidth="1" strokeLinejoin="round"
          >
            <path className="box-face box-face__left" d={polyPath(box.left)} fill="var(--box-left)" />
            <path className="box-face box-face__right" d={polyPath(box.right)} fill="var(--box-right)" />
            <path className="box-face box-face__top" d={polyPath(box.top)} fill="var(--box-top)" />
          </motion.g>
        ))}

        {/* cinta proyectada (top + baja por cara izquierda) */}
        <motion.g
          className="box-stack__tape"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...spring.soft, delay: reduce ? 0 : 0.42 }}
          fill="var(--box-tape)"
        >
          <path className="box-tape__top" d={polyPath(tapeTop)} opacity="0.9" stroke="var(--box-edge)" strokeWidth="0.5" strokeLinejoin="round" />
          <path className="box-tape__left" d={polyPath(tapeLeft)} opacity="0.82" stroke="var(--box-edge)" strokeWidth="0.5" strokeLinejoin="round" />
        </motion.g>

        {/* etiqueta en la cara derecha */}
        <motion.g
          className="box-stack__label"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...spring.soft, delay: reduce ? 0 : 0.5 }}
        >
          <path d={polyPath(labelFace)} fill="var(--box-label)" stroke="var(--box-edge)" strokeWidth="0.6" strokeLinejoin="round" />
        </motion.g>
      </svg>
      <span className="sr-only">Pila de tres cajas apiladas con cinta y etiqueta</span>
    </motion.div>
  )
}
