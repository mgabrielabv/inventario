import { motion, useReducedMotion, type Variants } from 'framer-motion'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Boxes, ClipboardList, PackageSearch, TrendingUp } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { StatusDot } from '../../components/ui/StatusDot'
import { RollingNumber } from '../../motion/components/RollingNumber'
import { Reveal } from '../../motion/components/Reveal'
import { useAuth } from '../../app/providers/auth-provider'
import { getActivity } from '../../logic/services/audit'
import { formatRelativeTime, formatShortDate } from '../../logic/services/formatters'
import { formatMoney } from '../../logic/services/pricing'
import {
  compareUrgency, getDailyFlow, getInventorySummary, getProductStatus, needsReplenishment,
} from '../../logic/services/stock'
import { useInventoryStore } from '../../logic/store/inventory'
import { useOrdersStore } from '../../logic/store/orders'
import { dur, ease, panelMotion, spring } from '../../motion/tokens'
import { motionSafe, staggerDelay } from '../../motion/helpers'

/** Los KPI heredan el stagger de Reveal; la barra crece desde la base. */
const kpiVariants: Variants = {
  hidden: { opacity: 0, y: panelMotion.kpiRise },
  show: {
    opacity: 1,
    y: 0,
    transition: { y: spring.soft, opacity: { duration: dur.base, ease: ease.easeOutQuint } },
  },
}

export const AdminDashboardPage = () => {
  const reduce = useReducedMotion()
  const { can, user } = useAuth()
  const products = useInventoryStore((state) => state.products)
  const movements = useInventoryStore((state) => state.movements)
  const orders = useOrdersStore((state) => state.orders)

  const summary = useMemo(
    () => getInventorySummary(products, movements, orders),
    [products, movements, orders],
  )
  const flow = useMemo(() => getDailyFlow(movements, 14), [movements])
  const peak = Math.max(1, ...flow.flatMap((day) => [day.entradas, day.salidas]))
  const height = (value: number): string => `${Math.max(2, Math.round((value / peak) * 100))}%`

  const pendientes = useMemo(
    () => orders.filter((order) => order.estado === 'Pendiente').slice(0, 5),
    [orders],
  )
  const reposicion = useMemo(
    () => products
      .filter((product) => !product.archivado && needsReplenishment(product, orders))
      .sort((a, b) => compareUrgency(a, b, orders))
      .slice(0, 5),
    [products, orders],
  )
  const activity = getActivity().slice(0, 6)

  const kpis: Array<{ label: string; value: ReactNode; detail: ReactNode; icon: ReactNode }> = [
    {
      label: 'Pedidos por atender',
      value: <RollingNumber value={summary.pedidosPorAtender} ariaLabel={`${summary.pedidosPorAtender} pedidos por atender`} />,
      detail: 'En estado pendiente',
      icon: <ClipboardList size={18} strokeWidth={1.5} />,
    },
    {
      label: 'Ventas de hoy',
      value: (
        <RollingNumber
          value={formatMoney(summary.ventasHoy)}
          ariaLabel={`Ventas de hoy ${formatMoney(summary.ventasHoy)}`}
        />
      ),
      detail: 'Pedidos entregados hoy',
      icon: <TrendingUp size={18} strokeWidth={1.5} />,
    },
    {
      label: 'Necesitan reposición',
      value: <RollingNumber value={summary.needsReplenishment} ariaLabel={`${summary.needsReplenishment} productos por reponer`} />,
      detail: 'Por debajo del mínimo',
      icon: <PackageSearch size={18} strokeWidth={1.5} />,
    },
    {
      label: 'Unidades en stock/valor',
      value: <RollingNumber value={summary.units} ariaLabel={`${summary.units} unidades en stock`} />,
      detail: summary.value === null
        ? 'Sin costos registrados'
        : `Valor ${formatMoney(summary.value)}`,
      icon: <Boxes size={18} strokeWidth={1.5} />,
    },
  ]

  const isCatalogador = user?.role === 'Catalogador'
  const sinFoto = products.filter((p) => !p.archivado && (p.imagenes?.length ?? 0) === 0).length
  const sinDescripcion = products.filter((p) => !p.archivado && !p.descripcionCorta.trim() && !p.descripcion.trim()).length
  const borradores = products.filter((p) => !p.archivado && !p.publicado).length

  if (isCatalogador) {
    return (
      <div className="admin-page container-admin">
        <header className="admin-page-head">
          <div className="col">
            <p className="t-min t-muted">Contenido de la tienda</p>
            <h1 className="t-subtitle t-strong">Inicio</h1>
            <p className="t-caption t-pretty">Revisa fichas, completa fotos y descripciones, y prepara productos para publicar.</p>
          </div>
          <div className="admin-actions">
            <Link to="/admin/inventario" className="btn btn--primary btn--sm">Ir al catálogo</Link>
          </div>
        </header>

        <Reveal className="admin-kpi-grid">
          {[
            { label: 'Productos sin foto', value: sinFoto, detail: 'Necesitan imagen principal' },
            { label: 'Sin descripción', value: sinDescripcion, detail: 'Falta texto comercial' },
            { label: 'Borradores', value: borradores, detail: 'No publicados en tienda' },
            { label: 'Fichas activas', value: products.filter((p) => !p.archivado).length, detail: 'Catálogo total visible' },
          ].map((kpi) => (
            <motion.article className="kpi-card" key={kpi.label} variants={reduce ? motionSafe(kpiVariants) : kpiVariants}>
              <div className="kpi-card__top"><span className="kpi-label">{kpi.label}</span></div>
              <div className="kpi-value"><RollingNumber value={kpi.value} ariaLabel={`${kpi.value} ${kpi.label.toLowerCase()}`} /></div>
              <p className="kpi-detail">{kpi.detail}</p>
            </motion.article>
          ))}
        </Reveal>

        <Reveal className="admin-panel" delay={0.05}>
          <div className="admin-panel__head">
            <div>
              <h2 className="t-ui t-strong">Trabajo de contenido</h2>
              <p className="t-min t-muted">Tu rol puede editar fichas, fotos y descripciones. No puede modificar precio ni stock.</p>
            </div>
          </div>
          <p className="inline-note">
            Abre <Link to="/admin/inventario">Inventario</Link> para completar la información de los productos.
            Los cambios de precio, stock y movimientos los gestiona Administración u Operaciones.
          </p>
        </Reveal>
      </div>
    )
  }

  return (
    <div className="admin-page container-admin">
      <header className="admin-page-head">
        <div className="col">
          <p className="t-min t-muted">Panel de administración</p>
          <h1 className="t-subtitle t-strong">Resumen de hoy</h1>
          <p className="t-caption t-pretty">Inventario, pedidos y reposición en una sola vista.</p>
        </div>
        <div className="admin-actions">
          {can('registrar:movimiento') && <Link to="/admin/movimientos" className="btn btn--secondary btn--sm">Registrar movimiento</Link>}
          {can('registrar:movimiento') && <Link to="/admin/reposicion" className="btn btn--primary btn--sm">Ver reposición</Link>}
        </div>
      </header>

      <Reveal className="admin-kpi-grid">
        {kpis.map((kpi) => (
          <motion.article
            className="kpi-card"
            key={kpi.label}
            variants={reduce ? motionSafe(kpiVariants) : kpiVariants}
          >
            <div className="kpi-card__top">
              <span className="kpi-label">{kpi.label}</span>
              <span className="kpi-icon" aria-hidden="true">{kpi.icon}</span>
            </div>
            <div className="kpi-value">{kpi.value}</div>
            <p className="kpi-detail">{kpi.detail}</p>
          </motion.article>
        ))}
      </Reveal>

      <div className="admin-grid-2">
        <Reveal className="admin-panel" delay={0.05}>
          <div className="admin-panel__head">
            <div>
              <h2 className="t-ui t-strong">Flujo de los últimos 14 días</h2>
              <p className="t-min t-muted">Unidades por día, entradas y salidas</p>
            </div>
            <div className="admin-legend">
              <span><i className="admin-legend__mark admin-legend__mark--in" aria-hidden="true" />Entradas</span>
              <span><i className="admin-legend__mark admin-legend__mark--out" aria-hidden="true" />Salidas</span>
            </div>
          </div>
          <div className="admin-flow" role="img" aria-label="Barras de entradas y salidas de los últimos catorce días">
            <div className="admin-flow-bars">
              {flow.map((day, index) => (
                <div className="admin-flow-col" key={day.date.toISOString()}
                  title={`${day.label}: ${day.entradas} entradas · ${day.salidas} salidas`}>
                  <motion.div
                    className="admin-flow-bar admin-flow-bar--in"
                    style={{ height: height(day.entradas), transformOrigin: 'bottom' }}
                    initial={reduce ? undefined : { scaleY: panelMotion.barRise, opacity: 0 }}
                    whileInView={reduce ? undefined : { scaleY: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: dur.slow, ease: ease.easeOutQuint, delay: staggerDelay(index) }}
                  />
                  <motion.div
                    className="admin-flow-bar admin-flow-bar--out"
                    style={{ height: height(day.salidas), transformOrigin: 'bottom' }}
                    initial={reduce ? undefined : { scaleY: panelMotion.barRise, opacity: 0 }}
                    whileInView={reduce ? undefined : { scaleY: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: dur.slow, ease: ease.easeOutQuint, delay: staggerDelay(index) }}
                  />
                </div>
              ))}
            </div>
            <div className="admin-flow-labels" aria-hidden="true">
              {flow.map((day, index) => (
                <span key={day.date.toISOString()}>{index % 2 === 0 ? day.label : ''}</span>
              ))}
            </div>
          </div>
          <p className="t-min t-muted">
            Hoy: {summary.todayEntries} entradas · {summary.todayExits} salidas
          </p>
        </Reveal>

        <Reveal className="admin-panel" delay={0.1}>
          <div className="admin-panel__head">
            <div>
              <h2 className="t-ui t-strong">Pedidos recientes</h2>
              <p className="t-min t-muted">Últimos en cola</p>
            </div>
            <Link to="/admin/pedidos" className="admin-link">Ver todos <ArrowUpRight size={15} strokeWidth={1.5} /></Link>
          </div>
          {pendientes.length === 0 ? (
            <p className="inline-note">No hay pedidos pendientes en este momento.</p>
          ) : (
            <ul className="admin-list">
              {pendientes.map((order) => (
                <li className="admin-list__row" key={order.id}>
                  <div className="col">
                    <span className="order-code t-mid">{order.codigo}</span>
                    <span className="t-min t-muted">{order.cliente.nombre}</span>
                  </div>
                  <div className="admin-list__end">
                    <span className="t-mid t-num">{formatMoney(order.total)}</span>
                    <span className="t-min t-muted">{formatShortDate(order.fecha)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>

      <div className="admin-grid-2">
        <Reveal className="admin-panel" delay={0.05}>
          <div className="admin-panel__head">
            <div>
              <h2 className="t-ui t-strong">Reposición sugerida</h2>
              <p className="t-min t-muted">Ordenada por urgencia</p>
            </div>
            <Link to="/admin/reposicion" className="admin-link">Abrir lista <ArrowUpRight size={15} strokeWidth={1.5} /></Link>
          </div>
          {reposicion.length === 0 ? (
            <EmptyState compact title="Todo cubierto" description="Ningún producto está por debajo de su mínimo." />
          ) : (
            <ul className="admin-list">
              {reposicion.map((product) => {
                const status = getProductStatus(product, orders)
                return (
                  <li className="admin-list__row" key={product.id}>
                    <div className="col">
                      <span className="t-mid">{product.nombre}</span>
                      <span className="t-min t-muted">{product.codigo} · {product.ubicacion || 'Sin ubicación'}</span>
                    </div>
                    <StatusDot status={status.status} label={status.label} compact />
                  </li>
                )
              })}
            </ul>
          )}
        </Reveal>

        <Reveal className="admin-panel" delay={0.1}>
          <div className="admin-panel__head">
            <div>
              <h2 className="t-ui t-strong">Actividad reciente</h2>
              <p className="t-min t-muted">Últimos registros del panel</p>
            </div>
          </div>
          {activity.length === 0 ? (
            <p className="inline-note">Todavía no hay actividad registrada.</p>
          ) : (
            <ul className="admin-list">
              {activity.map((entry) => (
                <li className="admin-list__row admin-list__row--stack" key={entry.id}>
                  <div className="col">
                    <span className="t-mid">{entry.accion}</span>
                    <span className="t-caption t-pretty">{entry.detalle}</span>
                  </div>
                  <span className="t-min t-muted">
                    {entry.usuario} · {formatRelativeTime(entry.fecha)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>

      {can('editar:contenido') && (
        <Reveal className="admin-panel" delay={0.05}>
          <div className="admin-panel__head">
            <div>
              <h2 className="t-ui t-strong">Calidad de contenido</h2>
              <p className="t-min t-muted">Fichas que necesitan atención</p>
            </div>
            <Link to="/admin/inventario" className="admin-link">Abrir catálogo <ArrowUpRight size={15} strokeWidth={1.5} /></Link>
          </div>
          <ul className="admin-list">
            <li className="admin-list__row"><span className="t-mid">Sin foto</span><span className="t-num t-mid">{sinFoto}</span></li>
            <li className="admin-list__row"><span className="t-mid">Sin descripción</span><span className="t-num t-mid">{sinDescripcion}</span></li>
            <li className="admin-list__row"><span className="t-mid">Borradores sin publicar</span><span className="t-num t-mid">{borradores}</span></li>
          </ul>
        </Reveal>
      )}
    </div>
  )
}
