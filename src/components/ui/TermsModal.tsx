import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Modal } from './Modal'
import { PRIVACY_SECTIONS, TERMS_SECTIONS, TERMS_UPDATED, TERMS_VERSION } from '../../logic/services/terms'
import { BRAND } from '../../config/brand'

interface Props {
  open: boolean
  onClose: () => void
  kind?: 'terms' | 'privacy'
}

/** Modal de términos / privacidad con secciones colapsables. No sale del checkout. */
export const TermsModal = ({ open, onClose, kind = 'terms' }: Props) => {
  const sections = kind === 'terms' ? TERMS_SECTIONS : PRIVACY_SECTIONS
  const [expanded, setExpanded] = useState<string | null>(sections[0]?.title ?? null)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={kind === 'terms' ? 'Términos y condiciones' : 'Política de privacidad'}
      className="terms-modal"
    >
      <div className="terms-modal__meta">
        <span>Última actualización: {TERMS_UPDATED}</span>
        <span>Versión {TERMS_VERSION}</span>
      </div>
      <div className="terms-modal__body">
        {sections.map((section) => {
          const isOpen = expanded === section.title
          return (
            <section className={`terms-section ${isOpen ? 'is-open' : ''}`} key={section.title}>
              <button
                type="button"
                className="terms-section__toggle"
                aria-expanded={isOpen}
                onClick={() => setExpanded(isOpen ? null : section.title)}
              >
                <span>{section.title}</span>
                <ChevronDown size={18} strokeWidth={1.8} aria-hidden="true" />
              </button>
              {isOpen && <p className="terms-section__text">{section.body}</p>}
            </section>
          )
        })}
        {kind === 'terms' && (
          <p className="terms-modal__contact">
            Contacto: <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>
          </p>
        )}
      </div>
      <div className="terms-modal__footer">
        <button type="button" className="btn btn--primary" onClick={onClose}>Cerrar</button>
      </div>
    </Modal>
  )
}
