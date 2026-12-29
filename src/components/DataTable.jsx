import { ChevronLeft, ChevronRight } from 'lucide-react'

export function PageControls({ page, pages, onChange, total }) {
  return (
    <div className="table-footer">
      <span>Showing {total ? (page - 1) * 5 + 1 : 0}–{Math.min(page * 5, total)} of {total}</span>
      <div className="pagination-controls">
        <button aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={16} /></button>
        <span>Page {page} of {pages}</span>
        <button aria-label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)}><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}
