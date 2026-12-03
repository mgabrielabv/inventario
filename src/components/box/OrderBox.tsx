import { Check, Copy } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { BoxStack } from './BoxStack'
import { spring } from '../../motion/tokens'

/** Ensamblaje de cajas de la confirmación + etiqueta debajo con botón Copiar. */
export const OrderBox = ({ code, size = 280 }: { code: string; size?: number }) => {
  const reduce = useReducedMotion()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* sin portapapeles: no se rompe */
    }
  }

  return (
    <div className="order-box" style={{ maxWidth: size }}>
      <BoxStack size={size} float={false} />
      <motion.div
        className="order-box__label card"
        initial={reduce ? false : { opacity: 0, y: 10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ ...spring.soft, delay: reduce ? 0 : 0.35 }}
      >
        <span className="t-min t-muted">Código del pedido</span>
        <span className="order-code order-box__code">{code}</span>
        <button type="button" className="order-box__copy" onClick={() => void copy()} aria-label={`Copiar código ${code}`}>
          {copied ? <Check size={16} strokeWidth={2.4} /> : <Copy size={16} strokeWidth={1.8} />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </motion.div>
    </div>
  )
}
