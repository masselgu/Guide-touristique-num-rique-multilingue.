"use client"

import { X } from "lucide-react"

type EntityDialogProps = {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export function EntityDialog({ open, onClose, title, children }: EntityDialogProps) {
  if (!open) return null

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="admin-modal">
        <div className="admin-modal-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="admin-icon-button"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="admin-modal-body">
          {children}
        </div>
      </div>
    </div>
  )
}
