import { createHashRouter, Navigate } from 'react-router-dom'
import { AdminLayout } from './layouts/admin-layout'
import { StoreLayout } from './layouts/store-layout'
import { PublicLayout } from './layouts/public-layout'
import { CustomerRoute, PermissionRoute, ProtectedRoute } from './protected-route'
import { LoginPage } from '../pages/auth/login-page'
import { LandingPage } from '../pages/landing/landing-page'
import { CartPage } from '../pages/store/cart-page'
import { CatalogPage } from '../pages/store/catalog-page'
import { CollectionPage } from '../pages/store/collection-page'
import { CheckoutPage } from '../pages/store/checkout-page'
import { FavoritesPage } from '../pages/store/favorites-page'
import { HomePage } from '../pages/store/home-page'
import { OrderPage } from '../pages/store/order-page'
import { ProductPage } from '../pages/store/product-page'
import { TrackingPage } from '../pages/store/tracking-page'
import { AdminDashboardPage } from '../pages/admin/dashboard-page'
import { AdminInventoryPage } from '../pages/admin/inventory-page'
import { AdminMovementsPage } from '../pages/admin/movements-page'
import { AdminOrdersPage } from '../pages/admin/orders-page'
import { AdminCustomersPage } from '../pages/admin/customers-page'
import { AdminReplenishmentPage } from '../pages/admin/replenishment-page'
import { AdminReportsPage } from '../pages/admin/reports-page'
import { AdminSettingsPage } from '../pages/admin/settings-page'
import { ArtSheetPage } from '../pages/store/art-sheet-page'
import { CustomerSignInPage } from '../pages/customer/sign-in-page'
import { CustomerSignUpPage } from '../pages/customer/sign-up-page'
import { CustomerRecoverPage } from '../pages/customer/recover-page'
import { AccountPage } from '../pages/customer/account-page'
import { AccountOrdersPage } from '../pages/customer/account-orders-page'
import { AddressesPage } from '../pages/customer/addresses-page'
import { ProfilePage } from '../pages/customer/profile-page'

/**
 * La portada es pública; la tienda y el checkout exigen cuenta de cliente.
 * Seguimiento y pedido concreto siguen siendo públicos: se pueden consultar
 * con el código sin iniciar sesión.
 */
export const router = createHashRouter([
  { index: true, element: <LandingPage /> },
  {
    path: '/',
    element: <StoreLayout />,
    children: [
      { path: 'inicio', element: <CustomerRoute><HomePage /></CustomerRoute> },
      { path: 'tienda', element: <CustomerRoute><CatalogPage /></CustomerRoute> },
      { path: 'ofertas', element: <CustomerRoute><CollectionPage collectionKey="ofertas" /></CustomerRoute> },
      { path: 'mas-vendidos', element: <CustomerRoute><CollectionPage collectionKey="mas-vendidos" /></CustomerRoute> },
      { path: 'novedades', element: <CustomerRoute><CollectionPage collectionKey="novedades" /></CustomerRoute> },
      { path: 'tienda/:slug', element: <CustomerRoute><ProductPage /></CustomerRoute> },
      { path: 'carrito', element: <CustomerRoute><CartPage /></CustomerRoute> },
      { path: 'pagar', element: <CustomerRoute><CheckoutPage /></CustomerRoute> },
      { path: 'favoritos', element: <CustomerRoute><FavoritesPage /></CustomerRoute> },
      { path: 'arte', element: <ArtSheetPage /> },
      {
        path: 'cuenta',
        element: <CustomerRoute><AccountPage /></CustomerRoute>,
      },
      {
        path: 'cuenta/pedidos',
        element: <CustomerRoute><AccountOrdersPage /></CustomerRoute>,
      },
      {
        path: 'cuenta/pedidos/:codigo',
        element: <CustomerRoute><OrderPage /></CustomerRoute>,
      },
      {
        path: 'cuenta/direcciones',
        element: <CustomerRoute><AddressesPage /></CustomerRoute>,
      },
      {
        path: 'cuenta/perfil',
        element: <CustomerRoute><ProfilePage /></CustomerRoute>,
      },
    ],
  },
  {
    element: <PublicLayout />,
    children: [
      { path: 'cuenta/ingresar', element: <CustomerSignInPage /> },
      { path: 'cuenta/registro', element: <CustomerSignUpPage /> },
      { path: 'cuenta/registrar', element: <CustomerSignUpPage /> },
      { path: 'cuenta/recuperar', element: <CustomerRecoverPage /> },
      { path: 'seguimiento', element: <TrackingPage /> },
      { path: 'pedido/:codigo', element: <OrderPage /> },
    ],
  },
  { path: 'ingresar', element: <LoginPage /> },
  {
    path: 'admin',
    element: <ProtectedRoute><AdminLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'inventario', element: <PermissionRoute permission="editar:contenido"><AdminInventoryPage /></PermissionRoute> },
      { path: 'movimientos', element: <PermissionRoute permission="registrar:movimiento"><AdminMovementsPage /></PermissionRoute> },
      { path: 'pedidos', element: <PermissionRoute permission="avanzar:pedido"><AdminOrdersPage /></PermissionRoute> },
      {
        path: 'clientes',
        element: <PermissionRoute permission="ver:clientes"><AdminCustomersPage /></PermissionRoute>,
      },
      { path: 'reposicion', element: <PermissionRoute permission="registrar:movimiento"><AdminReplenishmentPage /></PermissionRoute> },
      { path: 'reportes', element: <PermissionRoute permission="ver:reportes"><AdminReportsPage /></PermissionRoute> },
      {
        path: 'configuracion',
        element: <PermissionRoute permission="configurar"><AdminSettingsPage /></PermissionRoute>,
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
