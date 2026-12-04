import type { Locale } from "./api"
import fr from "../messages/fr.json"
import en from "../messages/en.json"
import ar from "../messages/ar.json"

export const toolkitCopy: Record<Locale, Record<string, string>> = {
  fr: fr.toolkit,
  en: en.toolkit,
  ar: ar.toolkit,
}
