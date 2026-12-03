import { BRAND } from '../../config/brand'

/** Versión de términos y condiciones. Se guarda con el pedido aceptado. */
export const TERMS_VERSION = '2026-12-03.1'
export const TERMS_UPDATED = '2026-12-03'

export interface TermsSection { title: string; body: string }

/** Términos reales y claros para la demo (no es asesoramiento legal). */
export const TERMS_SECTIONS: TermsSection[] = [
  {
    title: '1. Naturaleza de la demo',
    body:
      `${BRAND.name} es una demostración. El pago es simulado: no se realiza ningún cobro real ` +
      'ni se procesa dinero. Todos los datos se guardan solo en tu navegador (localStorage/IndexedDB); ' +
      'no se envían a servidores externos.',
  },
  {
    title: '2. Pedidos y disponibilidad',
    body:
      'Los pedidos reservan stock al confirmar. La disponibilidad es orientativa y puede ajustarse si ' +
      'el stock cambia; si no podemos servir una línea, te avisamos y puedes cancelar esa parte.',
  },
  {
    title: '3. Entrega y retiro en tienda',
    body:
      'Los plazos y costos de entrega son estimaciones orientativas según la zona. El retiro en tienda ' +
      'es sin costo cuando está disponible. Las ventanas horarias son referenciales.',
  },
  {
    title: '4. Cambios y devoluciones',
    body:
      'Texto demostrativo para la demostración: no hay cobro real que reembolsar. En una tienda real ' +
      'aquí se detallaría la política de cambios y devoluciones aplicable.',
  },
  {
    title: '5. Datos personales',
    body:
      'Se guardan los datos que introduces (nombre, teléfono, correo, dirección, pedidos) únicamente ' +
      'en tu navegador para operar la demo. No se comparten con terceros ni se usan con fines publicitarios.',
  },
  {
    title: '6. Contacto',
    body: `Puedes escribirnos a ${BRAND.supportEmail} para cualquier duda sobre estos términos.`,
  },
]

export const PRIVACY_SECTIONS: TermsSection[] = [
  {
    title: 'Qué se guarda y dónde',
    body:
      'En esta demo tus datos se almacenan en tu navegador (localStorage/IndexedDB). No hay cuenta en ' +
      'un servidor remoto ni sincronización entre dispositivos.',
  },
  {
    title: 'Qué no se hace',
    body: 'No se usan datos para publicidad, no se venden a terceros y no se realiza seguimiento externo.',
  },
  {
    title: 'Tus derechos',
    body:
      'Puedes borrar los datos borrando el almacenamiento del sitio o usando el restablecimiento de la ' +
      `demo. Puedes consultarnos en ${BRAND.supportEmail}.`,
  },
]
