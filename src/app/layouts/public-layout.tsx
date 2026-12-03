import { Home, Moon, Sun } from 'lucide-react'
import { Outlet, Link } from 'react-router-dom'
import { BrandMark } from '../../components/brand/BrandMark'
import { useTheme } from '../providers/theme-provider'
import { storeName } from '../../logic/services/formatters'
import { useSettingsStore } from '../../logic/store/settings'

/**
 * Vista pública sin tienda: para visitantes sin sesión de cliente.
 * Cabecera mínima (marca + volver al inicio + tema) y pie mínimo.
 * NO renderiza categorías, buscador, carrito, favoritos, entrega ni enlaces a la tienda.
 */
export const PublicLayout = () => {
  const { theme, toggleTheme } = useTheme()
  const name = useSettingsStore((state) => storeName(state.settings))

  return (
    <div className="public-layout">
      <a className="skip-link" href="#main">Saltar al contenido</a>
      <header className="public-header">
        <div className="public-header__inner">
          <Link to="/" className="public-brand" aria-label={`${name}, volver al inicio`}>
            <BrandMark size={28} />
            <span className="public-brand__name">{name}</span>
          </Link>
          <div className="public-header__actions">
            <Link to="/" className="public-back" aria-label="Volver al inicio" title="Volver al inicio">
              <Home size={18} strokeWidth={1.8} aria-hidden="true" />
              <span className="public-back__text">Volver al inicio</span>
            </Link>
            <button
              type="button"
              className="icon-btn public-theme"
              aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={20} strokeWidth={1.5} /> : <Moon size={20} strokeWidth={1.5} />}
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="public-main">
        <Outlet />
      </main>

      <footer className="public-footer">
        <div className="public-footer__inner">
          <span className="public-brand"><BrandMark size={22} /> {name}</span>
          <nav aria-label="Pie">
            <Link to="/seguimiento">Seguir un pedido</Link>
            <Link to="/ingresar">Acceso del personal</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
