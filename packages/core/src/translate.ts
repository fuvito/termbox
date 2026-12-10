export type TFunc = (key: string, vars?: Record<string, string | number>) => string

// Looks text up in `strings`, then in `fallback` (English), then shows the key. {name} is replaced by vars.name.
// Kept apart from i18n.ts so a page can use it without bundling every built-in language.
export function createTranslator(strings: Record<string, string>, fallback: Record<string, string>): TFunc {
  return (key, vars) => {
    const template = strings[key] ?? fallback[key] ?? key
    if (!vars) return template
    return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`))
  }
}
