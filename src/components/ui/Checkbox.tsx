import { useId, type ReactNode } from 'react'

interface Props {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Contenido de la etiqueta (puede incluir enlaces/botones). */
  children: ReactNode
  /** id para el input; aria-describedby a ayuda/error. */
  id?: string
  name?: string
  invalid?: boolean
  describedBy?: string
  className?: string
  /** Permite shake/errores externos y foco programático vía ref. */
  inputRef?: React.Ref<HTMLInputElement>
  required?: boolean
  onClick?: (event: React.MouseEvent) => void
  dataField?: string
}

/**
 * Checkbox accesible reutilizable: área táctil 44px, caja visual 22x22, check
 * SVG que se dibuja al marcar, foco visible, aria-invalid y aria-describedby.
 * El input nativo se oculta con appearance:none (no display:none).
 */
export const Checkbox = ({
  checked, onChange, children, id, name, invalid = false, describedBy, className = '',
  inputRef, required, onClick, dataField,
}: Props) => {
  const autoId = useId()
  const inputId = id ?? `checkbox-${autoId}`
  return (
    <label
      className={`checkbox ${checked ? 'is-checked' : ''} ${invalid ? 'is-invalid' : ''} ${className}`.trim()}
      htmlFor={inputId}
    >
      <span className="checkbox__control">
        <input
          ref={inputRef}
          id={inputId}
          type="checkbox"
          name={name}
          className="checkbox__input"
          checked={checked}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          data-field={dataField}
          onChange={(event) => onChange(event.target.checked)}
          onClick={onClick}
        />
        <span className="checkbox__box" aria-hidden="true">
          <svg className="checkbox__check" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 13l4 4L19 7" />
          </svg>
        </span>
      </span>
      <span className="checkbox__label">{children}</span>
    </label>
  )
}
