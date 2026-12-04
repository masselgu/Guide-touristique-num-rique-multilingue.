"use client"

import { useCallback, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { Check, ChevronDown, Languages, LogIn, Menu, Monitor, Moon, Search, Sun, UserRound, X } from "lucide-react"
import type { Locale } from "@/lib/api"
import { hasPermission } from "@/lib/permissions"
import { toolkitCopy } from "@/lib/toolkit-copy"
import { useTheme } from "@/lib/preferences"
import type { Role } from "@/lib/storage"
import { AccessibilityControls } from "./accessibility-controls"
import { LocationMenu } from "./location-control"
import { useDismiss } from "./ui/use-dismiss"

const roles: Role[] = ["visitor", "contributor", "administrator"]

function AccountMenu({ t, role, setRole, onLogin }: { t: Record<string, string>; role: Role; setRole: (role: Role) => void; onLogin: () => void }) {
  const u = useTranslations("ui")
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)
  const roleLabel: Record<Role, string> = { visitor: t.visitor, contributor: t.contributor, administrator: t.administrator }
  return (
    <div className="menu-anchor" ref={ref}>
      <button type="button" className="account-button" aria-expanded={open} aria-label={u("account")} onClick={() => setOpen((value) => !value)}>
        <UserRound size={17} aria-hidden="true" />
        <span className="account-label">{role === "visitor" ? t.login : roleLabel[role]}</span>
        <ChevronDown size={14} aria-hidden="true" className="account-caret" />
      </button>
      {open && (
        <div className="popover account-popover" role="group" aria-label={u("account")}>
          <button type="button" className="primary-button full-button" onClick={() => { close(); onLogin() }}><LogIn size={16} aria-hidden="true" />{t.login}</button>
          <div className="role-group" role="radiogroup" aria-label={u("demoPreview")}>
            <p className="popover-label">{u("demoPreview")} · {t.demoOnly}</p>
            {roles.map((item) => (
              <button key={item} type="button" role="radio" aria-checked={role === item} className={`role-option${role === item ? " is-active" : ""}`} onClick={() => setRole(item)}>
                <span>{roleLabel[item]}</span>{role === item && <Check size={15} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function Header({ locale, setLocale, view, setView, role, setRole, t, savedCount, onOpenSearch }: {
  locale: Locale
  setLocale: (locale: Locale) => void
  view: string
  setView: (view: string) => void
  role: Role
  setRole: (role: Role) => void
  t: Record<string, string>
  savedCount: number
  onOpenSearch: () => void
}) {
  const u = useTranslations("ui")
  const theme = useTheme()
  const [menu, setMenu] = useState(false)
  const navigate = (destination: string) => { setMenu(false); setView(destination) }
  const links: [string, string][] = [
    ["home", t.home],
    ["search", t.browse],
    ["map", t.map],
    ["favorites", t.favorites],
    ["itinerary", t.itinerary],
    ["toolkit", toolkitCopy[locale].tools],
    ...(hasPermission(role, "contributions", "read") && role !== "visitor" ? [["contributions", t.mySubmissions] as [string, string]] : []),
    ...(hasPermission(role, "contributions", "create") && role !== "visitor" ? [["contribute", t.contribute] as [string, string]] : []),
    ...(role === "administrator" ? [["admin", t.admin] as [string, string]] : []),
  ]
  const ThemeIcon = theme.choice === "system" ? Monitor : theme.resolved === "dark" ? Moon : Sun
  const themeName = { system: u("themeSystem"), light: u("themeLight"), dark: u("themeDark") }[theme.choice]
  return (
    <header className={`header${links.length > 6 ? " header-dense" : ""}`}>
      <a className="brand" href={`/${locale}`} onClick={(event) => { event.preventDefault(); navigate("home") }} aria-label={`Maroc Guide — ${t.home}`}>
        <span className="brand-mark" aria-hidden="true">م</span>
        <span className="brand-text">MAROC <i>GUIDE</i></span>
      </a>
      <nav id="primary-navigation" className={menu ? "nav nav-open" : "nav"} aria-label={t.browse}>
        {links.map(([id, label]) => (
          <button key={id} type="button" className="nav-link" aria-current={view === id ? "page" : undefined} onClick={() => navigate(id)}>
            {label}
            {id === "favorites" && savedCount > 0 && <span className="nav-count" aria-label={String(savedCount)}>{savedCount}</span>}
          </button>
        ))}
      </nav>
      <div className="header-actions">
        <button type="button" className="icon-button palette-trigger" aria-label={u("openCommand")} title={`${u("openCommand")} (Ctrl K)`} onClick={onOpenSearch}>
          <Search size={18} aria-hidden="true" />
        </button>
        <LocationMenu locale={locale} />
        <button type="button" className="icon-button" aria-label={`${u("themeToggle")} — ${themeName}`} title={`${u("theme")}: ${themeName}`} onClick={theme.cycle}>
          <ThemeIcon size={18} aria-hidden="true" />
        </button>
        <AccessibilityControls locale={locale} />
        <label className="select-language">
          <Languages size={16} aria-hidden="true" />
          <select aria-label={t.languageLabel} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
            <option value="fr">FR</option>
            <option value="en">EN</option>
            <option value="ar">عربي</option>
          </select>
        </label>
        <AccountMenu t={t} role={role} setRole={setRole} onLogin={() => navigate("login")} />
        <button type="button" className="mobile-menu" aria-label={menu ? t.closeMenu : t.openMenu} aria-expanded={menu} aria-controls="primary-navigation" onClick={() => setMenu((value) => !value)}>
          {menu ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  )
}
