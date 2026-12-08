import type { Locale } from "./api"
import fr from "../messages/fr.json"
import en from "../messages/en.json"
import ar from "../messages/ar.json"

const bundles = { fr, en, ar }

export const homeCopy: Record<Locale, Record<string, string>> = {
  fr: fr.home,
  en: en.home,
  ar: ar.home,
}

export const regionNames: Record<string, Record<Locale, string>> = Object.fromEntries(
  Object.keys(fr.regions).map((key) => [
    key,
    {
      fr: bundles.fr.regions[key as keyof typeof fr.regions],
      en: bundles.en.regions[key as keyof typeof en.regions],
      ar: bundles.ar.regions[key as keyof typeof ar.regions],
    },
  ]),
)
