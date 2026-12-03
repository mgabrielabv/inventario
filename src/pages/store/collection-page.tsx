import { ArrowRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useMemo } from 'react'
import { ProductCard } from '../../components/store/ProductCard'
import { ProductStage } from '../../components/store/ProductStage'
import { BRAND } from '../../config/brand'
import {
  COLLECTION_INFO, getCollection, type CollectionKey,
} from '../../logic/services/collections'
import { getAvailable } from '../../logic/services/stock'
import { realProducts } from '../../logic/services/real-products'
import { pluralize } from '../../logic/services/formatters'
import { useOrdersStore } from '../../logic/store/orders'
import { useFavoritesStore } from '../../logic/store/favorites'
import { useRecentStore } from '../../logic/store/recent'

const KEYS: CollectionKey[] = ['ofertas', 'mas-vendidos', 'novedades']

/** Página dedicada de colección curada. */
export const CollectionPage = ({ collectionKey }: { collectionKey: CollectionKey }) => {
  const params = useParams()
  const key = KEYS.includes(params.key as CollectionKey)
    ? (params.key as CollectionKey)
    : collectionKey

  const orders = useOrdersStore((state) => state.orders)
  const favorites = useFavoritesStore((state) => state.ids)
  const recent = useRecentStore((state) => state.ids)

  const products = useMemo(() => {
    const context = { orders, favorites, recent }
    return getCollection(key, realProducts, context)
  }, [key, orders, favorites, recent])

  const info = COLLECTION_INFO[key]

  return (
    <div className="eshop-collection" data-collection={key}>
      <header className="eshop-collection__hero eshop-collection__hero-wrap">
        <ProductStage className="eshop-collection__stage" escenario="natural">
          <div className="eshop-collection__copy">
            <p className="eshop-eyebrow">Colección</p>
            <h1 className="eshop-collection__title">{info.title}</h1>
            <p className="eshop-collection__desc">{info.description}</p>
            <p className="eshop-collection__count" aria-live="polite">
              {products.length} {pluralize(products.length, 'producto', 'productos')}
            </p>
            <div className="eshop-collection__actions">
              <Link className="btn btn--secondary eshop-collection__all" to="/tienda">
                Ver todo el catálogo <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </ProductStage>
      </header>

      <div className="eshop-collection__body eshop-collection__hero-wrap">
        {products.length === 0 ? (
          <p className="eshop-collection__empty">Aún no hay productos en esta colección.</p>
        ) : (
          <ul className="eshop-grid eshop-collection__grid">
            {products.map((product) => (
              <li className="eshop-grid__cell" key={product.id}>
                <ProductCard product={product} available={getAvailable(product, orders)} />
              </li>
            ))}
          </ul>
        )}
        <p className="eshop-collection__footer">
          ¿No encuentras lo que buscas? <Link to="/tienda">Explora todo {BRAND.name}</Link>
        </p>
      </div>
    </div>
  )
}
