export type TFunc = (key: string, vars?: Record<string, string | number>) => string

// The plural category of a number in a language: "one", "other", and for languages that have them "zero", "two",
// "few" and "many". The browser knows the rules of the languages it ships with; Kinyarwanda (which it does
// not list as having a singular) and codes it does not know use the English rule, since whoever writes a
// language pack gives the singular as "key.one".
export function pluralCategory(locale: string, n: number): string {
  if (locale !== 'rw') {
    try {
      const rules = new Intl.PluralRules(locale)
      if (rules.resolvedOptions().locale.split('-')[0] === locale.split('-')[0].toLowerCase()) return rules.select(n)
    } catch {
      // not a valid language code: use the English rule below
    }
  }
  return n === 1 ? 'one' : 'other'
}

// Language packs made before plural variants had a separate "sources.termCountPlural" and the singular as
// "sources.termCount". Read such a pack as the new form: general text "sources.termCount", singular ".one".
function withLegacyPlural(strings: Record<string, string>): Record<string, string> {
  const plural = strings['sources.termCountPlural']
  if (plural === undefined) return strings
  const { 'sources.termCountPlural': _old, ...rest } = strings
  return { ...rest, 'sources.termCount': plural, ...(rest['sources.termCount'] !== undefined && { 'sources.termCount.one': rest['sources.termCount'] }) }
}

// Looks text up in `strings`, then in `fallback` (English), then shows the key. {name} is replaced by vars.name.
// A text that depends on a number has variants named after the plural category: "key" is the general one
// (the "other" form), "key.one" is the singular. The number is vars.count, or vars.plural when count is
// already formatted text such as "3,326". Kept apart from i18n.ts so a page can use it without bundling
// every built-in language.
export function createTranslator(rawStrings: Record<string, string>, fallback: Record<string, string>, locale = 'en'): TFunc {
  const strings = withLegacyPlural(rawStrings)
  return (key, vars) => {
    const n = typeof vars?.count === 'number' ? vars.count : typeof vars?.plural === 'number' ? vars.plural : null
    const category = n === null ? 'other' : pluralCategory(locale, n)
    const pick = (from: Record<string, string>) =>
      (category === 'other' ? from[`${key}.other`] : (from[`${key}.${category}`] ?? from[`${key}.other`])) ?? from[key]
    const template = pick(strings) ?? pick(fallback) ?? key
    if (!vars) return template
    return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`))
  }
}
