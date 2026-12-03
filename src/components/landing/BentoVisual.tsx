import {
  Boxes, Check, Compass, Headphones, Heart, Lock, MapPin, Package,
  ShieldCheck, Sparkles,
} from 'lucide-react'
import { ProductImage } from '../store/ProductImage'
import { formatMoney } from '../../logic/services/pricing'
import { realProducts } from '../../logic/services/real-products'
import type { Product } from '../../logic/types'

const PRODUCT_BY_ID = new Map(realProducts.map((product) => [product.id, product]))

const productOr = (id: string): Product | undefined => {
  const product = PRODUCT_BY_ID.get(id)
  return product && product.publicado !== false ? product : undefined
}

const TRUST_PRODUCT = productOr('dj-101')
const FAN_PRODUCTS = ['dj-101', 'dj-106', 'dj-123']
  .map((id) => productOr(id))
  .filter((product): product is Product => Boolean(product))

const DEPARTAMENTOS = [
  { icon: Boxes, label: 'Tecnología' },
  { icon: Headphones, label: 'Accesorios' },
  { icon: MapPin, label: 'Hogar' },
  { icon: Compass, label: 'Deportes' },
  { icon: ShieldCheck, label: 'Cuidado' },
  { icon: Sparkles, label: 'Alimentos' },
]

const TrustVisual = () => {
  const product = TRUST_PRODUCT
  const stock = Math.max(1, Math.min(product?.stock ?? 12, 99))
  const price = formatMoney(product?.precio ?? 0)
  return (
    <span className="bento-visual bento-visual--trust" aria-hidden="true">
      <span className="bento-trust__halo" />
      <span className="bento-tag">
        <span className="bento-tag__row">
          <span className="bento-tag__photo">
            {product ? <ProductImage product={product} /> : <Sparkles size={34} />}
          </span>
          <span className="bento-tag__meta">
            <span className="bento-tag__kicker">Etiqueta real del catálogo</span>
            <strong className="bento-tag__name">{product?.nombre ?? 'Producto'}</strong>
            <span className="bento-tag__price">{price}</span>
          </span>
        </span>
        <span className="bento-tag__stamp">
          <i />
          {`Existencias reales: ${stock} disponibles`}
        </span>
        <span className="bento-tag__bar">
          <i style={{ width: `${Math.min(100, Math.round((stock / 60) * 100))}%` }} />
        </span>
      </span>
    </span>
  )
}

const TRIP_LABELS = ['Recibido', 'Preparando', 'En ruta', 'Entregado']

const TripVisual = () => (
  <span className="bento-visual bento-visual--trip" aria-hidden="true">
    <span className="bento-trip__nodes">
      <span className="bento-trip__rail"><span className="bento-trip__fill" /></span>
      {TRIP_LABELS.map((label, index) => (
        <span className={`bento-trip__node bento-trip__node--${index + 1}`} key={label}>
          <i />
          <b>{label}</b>
        </span>
      ))}
      <span className="bento-trip__box"><Package size={16} strokeWidth={1.8} /></span>
    </span>
  </span>
)

const FanVisual = () => (
  <span className="bento-visual bento-visual--fan" aria-hidden="true">
    <span className="bento-fan">
      {FAN_PRODUCTS.map((product, index) => (
        <span className={`bento-fan__card bento-fan__card--${index + 1}`} key={product.id}>
          <ProductImage product={product} />
        </span>
      ))}
      <span className="bento-fan__new">
        <Sparkles size={12} /> Nuevo
      </span>
    </span>
  </span>
)

const DepartmentsVisual = () => (
  <span className="bento-visual bento-visual--departments" aria-hidden="true">
    {DEPARTAMENTOS.map(({ icon: Icon, label }, index) => (
      <span className={`bento-department bento-department--${index + 1}`} key={label}>
        <Icon size={20} strokeWidth={1.7} />
      </span>
    ))}
  </span>
)

const PriceVisual = () => (
  <span className="bento-visual bento-visual--price" aria-hidden="true">
    <span className="bento-price">
      <span className="bento-price__row">
        <span className="bento-price__before">USD 149,99</span>
        <span className="bento-price__pill">-14 %</span>
      </span>
      <strong className="bento-price__now">USD 129,99</strong>
      <span className="bento-price__total">Total · <i>USD 129,99</i></span>
    </span>
  </span>
)

const HeartVisual = () => (
  <span className="bento-visual bento-visual--heart" aria-hidden="true">
    <span className="bento-heart">
      <Heart size={46} strokeWidth={1.5} />
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
    <span className="bento-favorites">
      <span><i /> <b>{FAN_PRODUCTS[1]?.nombre.split(' ').slice(0, 2).join(' ') ?? 'Favorito'}</b></span>
      <span><i /> {FAN_PRODUCTS[2]?.nombre.split(' ').slice(0, 2).join(' ') ?? 'Favorito'}</span>
      <span><i /> Guardado para después</span>
    </span>
  </span>
)

const ShieldVisual = () => (
  <span className="bento-visual bento-visual--shield" aria-hidden="true">
    <span className="bento-shield">
      <svg viewBox="0 0 120 120" className="bento-shield__ring" aria-hidden="true">
        <circle cx="60" cy="60" r="52" />
      </svg>
      <span className="bento-shield__body">
        <ShieldCheck size={54} strokeWidth={1.3} />
        <Lock size={20} strokeWidth={2.2} className="bento-shield__lock" />
        <Check size={16} strokeWidth={3} className="bento-shield__check" />
      </span>
    </span>
  </span>
)

const VISUALS = {
  a: TrustVisual,
  b: TripVisual,
  c: FanVisual,
  d: DepartmentsVisual,
  e: PriceVisual,
  f: HeartVisual,
  g: ShieldVisual,
} as const

export type BentoArea = keyof typeof VISUALS

/** Ilustración decorativa grande de cada tarjeta del bento: ocupa el hueco. */
export const BentoVisual = ({ area }: { area: BentoArea }) => {
  const Visual = VISUALS[area]
  return (
    <span className="landing-bento__visual-slot" aria-hidden="true">
      <Visual />
    </span>
  )
}
