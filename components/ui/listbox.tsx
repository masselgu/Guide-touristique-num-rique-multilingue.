"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"

export type ListboxOption = {
  value: string
  label: string
}

export function Listbox({
  value,
  onChange,
  options,
  ariaLabel,
  className = "",
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  options: ListboxOption[]
  ariaLabel: string
  className?: string
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, options.findIndex((o) => o.value === value)),
  )
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const selected = options.find((o) => o.value === value)
  const displayLabel = selected?.label ?? placeholder ?? options[0]?.label ?? ""

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      if (!open) {
        const idx = Math.max(0, options.findIndex((o) => o.value === value))
        setActiveIndex(idx)
        setOpen(true)
      } else if (event.key === "ArrowDown") {
        setActiveIndex((i) => (i + 1) % options.length)
      } else if (event.key === "ArrowUp") {
        setActiveIndex((i) => (i - 1 + options.length) % options.length)
      } else if (event.key === "Enter" || event.key === " ") {
        const option = options[activeIndex]
        if (option) onChange(option.value)
        setOpen(false)
      }
    }
  }

  return (
    <div ref={rootRef} className={`ui-listbox ${className}`}>
      <button
        type="button"
        className="ui-listbox-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => {
          const idx = Math.max(0, options.findIndex((o) => o.value === value))
          setActiveIndex(idx)
          setOpen((v) => !v)
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="ui-listbox-value">{displayLabel}</span>
        <ChevronDown size={14} className="ui-listbox-chevron" aria-hidden="true" />
      </button>
      {open && (
        <ul id={listId} role="listbox" aria-label={ariaLabel} className="ui-listbox-menu">
          {options.map((option, index) => {
            const isSelected = option.value === value
            const isActive = index === activeIndex
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                className={`ui-listbox-option${isSelected ? " is-selected" : ""}${isActive ? " is-active" : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
              >
                <span>{option.label}</span>
                {isSelected && <Check size={14} aria-hidden="true" />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
