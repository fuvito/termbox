// Suggestions go by email: the page opens the person's own mail app, so TermBox has no form, no
// service and no address that strangers can post to. Nothing is sent from this page.
export const SUGGESTION_EMAIL = 'termbox365@gmail.com'

export function suggestionLink(version: string): string {
  const subject = 'TermBox on the web: suggestion'
  const body = `What would you like TermBox to do, or what went wrong?\n\n\n\n---\nTermBox on the web ${version}`
  return `mailto:${SUGGESTION_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
