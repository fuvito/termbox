import { matchRange, splitMatch } from '@termbox/core/highlight'

// Text with the first match of the query highlighted. Accents and capital letters do not matter
// ("cafe" marks "Café"), as in the search itself.
export function Marked({ text, query }: { text: string; query: string }) {
  const { before, match, after } = splitMatch(text, matchRange(text, query))
  if (!match) return <>{text}</>
  return (
    <>
      {before}
      <mark className="tb-mark">{match}</mark>
      {after}
    </>
  )
}
