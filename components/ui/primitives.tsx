"use client"

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "./button"

export { Button } from "./button"

export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`mg-card ${className}`.trim()} {...props} />
}

export function Badge({ children, className = "", tone = "sand", ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: "sand" | "terra" | "blue" | "gold" }) {
  return <span className={`mg-badge mg-badge-${tone} ${className}`.trim()} {...props}>{children}</span>
}

type Tab = { id: string; label: string; disabled?: boolean }

export function Tabs({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: Tab[]
  value: string
  onChange: (value: string) => void
  label: string
}) {
  const id = useId()
  return (
    <div className="mg-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`${id}-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          disabled={tab.disabled}
          className={value === tab.id ? "is-active" : ""}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export function Dialog({
  open,
  title,
  closeLabel,
  onOpenChange,
  children,
}: {
  open: boolean
  title: string
  closeLabel: string
  onOpenChange: (open: boolean) => void
  children: ReactNode
}) {
  const titleId = useId()
  const dialogRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialogRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange(false)
        return
      }
      if (event.key !== "Tab" || !dialogRef.current) return
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ))
      if (!focusable.length) {
        event.preventDefault()
        dialogRef.current.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      previousFocus?.focus()
    }
  }, [open, onOpenChange])

  if (!open) return null
  return (
    <div className="mg-dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onOpenChange(false)}>
      <section ref={dialogRef} className="mg-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <header className="mg-dialog-header">
          <h2 id={titleId}>{title}</h2>
          <Button variant="ghost" size="icon" aria-label={closeLabel} onClick={() => onOpenChange(false)}><X size={18} /></Button>
        </header>
        {children}
      </section>
    </div>
  )
}

export function Toast({
  message,
  onClose,
  duration = 4000,
  dismissLabel,
}: {
  message: string
  onClose: () => void
  duration?: number
  dismissLabel: string
}) {
  useEffect(() => {
    if (!message || duration <= 0) return
    const timer = window.setTimeout(onClose, duration)
    return () => window.clearTimeout(timer)
  }, [duration, message, onClose])

  if (!message) return null
  return (
    <div className="mg-toast" role="status" aria-live="polite">
      <span>{message}</span>
      <Button variant="ghost" size="icon" aria-label={dismissLabel} onClick={onClose}><X size={16} /></Button>
    </div>
  )
}

export function Skeleton({ className = "", label }: { className?: string; label?: string }) {
  return <div className={`mg-skeleton ${className}`.trim()} aria-hidden={label ? undefined : true} aria-label={label} role={label ? "status" : undefined} />
}

export function EmptyState({
  title,
  description,
  action,
  className = "",
}: {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <section className={`mg-empty-state ${className}`.trim()}>
      <span className="mg-empty-mark" aria-hidden="true">م</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action}
    </section>
  )
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="mg-section-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="mg-section-description">{description}</p>}
      </div>
      {action && <div className="mg-section-action">{action}</div>}
    </div>
  )
}

export function FilterChip({
  children,
  selected = false,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`mg-filter-chip ${selected ? "is-selected" : ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  )
}
