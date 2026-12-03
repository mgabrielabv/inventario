import { motion, useReducedMotion } from 'framer-motion'
import { iso, type Point } from '../art/iso'
import { boxReveal, spring } from '../../motion/tokens'

interface Props { size?: number; className?: string; float?: boolean }

const fmt = (n: number): string => n.toFixed(2)

/** Caja isométrica 2:1; tres caras; eje vertical compartido en x=0. */
const isoBox = (halfW: number, halfD: number, height: number, zBase: number, cell: number) => {
  const B = iso(halfW, -halfD, zBase, cell)
  const C = iso(halfW, halfD, zBase, cell)
  const D = iso(-halfW, halfD, zBase, cell)
  const A2 = iso(-halfW, -halfD, zBase + height, cell)
  const B2 = iso(halfW, -halfD, zBase + height, cell)
  const C2 = iso(halfW, halfD, zBase + height, cell)
  const D2 = iso(-halfW, halfD, zBase + height, cell)
  return {
    top: [A2, B2, C2, D2],
    left: [D, C, C2, D2],
    right: [B, C, C2, B2],
  }
}

const poly = (points: Point[]): string => points.map((p) => `${fmt(p.x)},${fmt(p.y)}`).join(' ')

interface BoxDef { halfW: number; halfD: number; height: number; zBase: number; scaleLabel: string }

const CELL = 42

export const BoxStack = ({ size = 360, className = '', float = true }: Props) => {
  const reduce = useReducedMotion()

  // Cajas concéntricas, tamaños decrecientes (100/82/64%), apiladas por z.
  const baseSize = 1
  const boxes: BoxDef[] = [
    { halfW: baseSize / 2, halfD: baseSize / 2, height: 0.42, zBase: 0, scaleLabel: '100%' },
    { halfW: baseSize * 0.82 / 2, halfD: baseSize * 0.82 / 2, height: 0.42, zBase: 0.42, scaleLabel: '82%' },
    { halfW: baseSize * 0.64 / 2, halfD: baseSize * 0.64 / 2, height: 0.42, zBase: 0.84, scaleLabel: '64%' },
  ]

  const faces = boxes.map((b) => ({ def: b, ...isoBox(b.halfW, b.halfD, b.height, b.zBase, CELL) }))
  const allPoints = faces.flatMap((f) => [...f.top, ...f.left, ...f.right])
  const xs = allPoints.map((p) => p.x)
  const ys = allPoints.map((p) => p.y)
  const pad = 10
  const maxAbsX = Math.max(1, ...xs.map((x) => Math.abs(x))) + pad
  const minY = Math.min(...ys) - pad
  const maxY = Math.max(...ys) + pad
  const viewBox = `${fmt(-maxAbsX)} ${fmt(minY)} ${fmt(maxAbsX * 2)} ${fmt(maxY - minY)}`
  const shadowCy = fmt(maxY - pad / 2)

  // Cinta centrada recorriendo la tapa superior + dos caras.
  const top = faces[faces.length - 1]!
  const t = top.top
  const tcx = (t[0]!.x + t[1]!.x + t[2]!.x + t[3]!.x) / 4
  const tcy = (t[0]!.y + t[1]!.y + t[2]!.y + t[3]!.y) / 4

  return (
    <motion.div
      className={`box-stack ${className}`.trim()}
      style={{ width: size, height: size * 0.8 }}
      animate={float && !reduce ? { y: [0, boxReveal.floatY, 0] } : undefined}
      transition={reduce ? undefined : { duration: boxReveal.floatDuration, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg viewBox={viewBox} width="100%" height="100%" role="img" aria-label="Cajas ensambladas">
        {/* sombra proyectada sincronizada con el conjunto */}
        <motion.ellipse
          className="box-stack__shadow"
          cx="0"
          cy={shadowCy}
          rx={fmt(maxAbsX * 0.72)}
          ry="7"
          fill="var(--box-shadow)"
          opacity="0.45"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 0.45 }}
          transition={{ ...spring.soft, delay: reduce ? 0 : boxReveal.tapeDelay }}
        />
        {faces.map((face, index) => (
          <motion.g
            key={face.def.scaleLabel}
            className={`box-stack__box box-stack__box--${index}`}
            initial={reduce ? false : { y: boxReveal.dropY, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ ...spring.soft, delay: reduce ? 0 : boxReveal.pieceDelays[index] ?? index * 0.12 }}
            stroke="var(--box-edge)"
            strokeWidth="0.8"
            strokeLinejoin="round"
          >
            <polygon className="box-face__left" points={poly(face.left)} fill="var(--box-left)" />
            <polygon className="box-face__right" points={poly(face.right)} fill="var(--box-right)" />
            <polygon className="box-face__top" points={poly(face.top)} fill="var(--box-top)" />
          </motion.g>
        ))}
        {/* Cinta de embalaje centrada */}
        <motion.g
          className="box-stack__tape"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...spring.soft, delay: reduce ? 0 : boxReveal.tapeDelay }}
          fill="var(--box-tape)"
        >
          <rect x={fmt(tcx - 3)} y={fmt(minY)} width="6" height={fmt(maxY - minY)} opacity="0.85" />
          <rect x={fmt(-maxAbsX)} y={fmt(tcy - 3)} width={fmt(maxAbsX * 2)} height="6" opacity="0.85" />
        </motion.g>
      </svg>
    </motion.div>
  )
}
