import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, children, size = '' }) {
  if (!open) return null
  return (
    <div className="modal-backdrop-custom" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-panel ${size}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-header-custom">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button>
        </header>
        <div className="modal-content-custom">{children}</div>
      </section>
    </div>
  )
}
