import type { Locale } from "./api"
import fr from "../messages/fr.json"
import en from "../messages/en.json"
import ar from "../messages/ar.json"

const bundles = { fr, en, ar }

export const categoryNames: Record<string, Record<Locale, string>> = Object.fromEntries(
  Object.keys(fr.categories).map((key) => [
    key,
    {
      fr: bundles.fr.categories[key as keyof typeof fr.categories],
      en: bundles.en.categories[key as keyof typeof en.categories],
      ar: bundles.ar.categories[key as keyof typeof ar.categories],
    },
  ]),
)

export const featureCopy = {
  fr: fr.feature,
  en: en.feature,
  ar: ar.feature,
} satisfies Record<Locale, Record<string, string>>
