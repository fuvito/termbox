# TermBox web — design guide

Written 2026-12-09. The web version keeps the TermBox look (brand blue, rounded cards, pill tags, highlighted matches) and uses the larger screen to be clearer. Colours and spacing come from `packages/core/src/tokens.ts`, so the extension, the iPhone app and the web cannot drift apart. Code: `apps/web/src/ui/` (components) and `apps/web/src/ui/ui.css` (styles). A live gallery of every component is at `#/design`.

## Principles

1. **Self-explanatory.** A first-time visitor knows what to do in five seconds: one search box in the middle, a sentence under it, a visible next step. Every icon-only button has a tooltip and an accessible name. Empty screens say what to do next
2. **Consistent.** One set of components, one set of colours, one spacing scale. No one-off styles. The same action looks and is named the same everywhere
3. **Calm and fast.** Search is the centre of the page. Little motion; nothing moves unless the user acts; "reduce motion" is respected
4. **Readable by everyone.** Text contrast at least 4.5:1 in light and dark, visible keyboard focus, works at 200% zoom, works with a keyboard and a screen reader, touch targets at least 40 x 40 px
5. **Same functions, same words** as the extension and the iPhone app

## Colour

From the shared tokens, applied as CSS variables (`--tb-*`) by `src/theme.ts`.

| Use | Variable |
|---|---|
| Header, primary buttons, selected switch | `--tb-brand` (`#3B4BC8`) |
| Page background / cards and inputs | `--tb-bg` / `--tb-surface` |
| Borders / input borders | `--tb-border` / `--tb-input-border` |
| Main text / secondary / hints | `--tb-text` / `--tb-secondary` / `--tb-muted` |
| Links and domain tags | `--tb-primary`, `--tb-tag`, `--tb-tag-text` |
| Errors and delete | `--tb-error` |
| Notices such as "Copied" | `--tb-warn` |
| Highlighted match | `--tb-mark` |
| Keyboard focus ring | `--tb-focus` |

Light and dark are both complete. The page starts from the system setting; the user can switch in the **More** menu.

## Type

Inter Variable (same as the extension), system fonts as fallback.

| Style | Size / weight | Use |
|---|---|---|
| Display | 28 / 700 | Page headline on the welcome screen |
| Title | 20 / 700 | Screen and dialog titles, header brand |
| Term | 18 / 700 | A term in a result |
| Body | 15 / 400 | Definitions and text |
| Label | 14 / 500-600 | Buttons, tabs, form labels |
| Small | 13 / 400 | Hints, sources, credits |

Line height 1.5 for body text. The text-size setting scales everything (rem units).

## Space, shape, layout

- Spacing: 4, 8, 12, 16, 24, 32, 48 px (the shared scale plus two larger steps)
- Radius: 8 (inputs, small buttons), 12 (cards), 16 (dialogs), pill (tags, switches, glossary picker)
- Page width: up to 1200 px, centred, 24 px side padding (16 px on phones)
- **Phone (under 720 px):** one column. Search on top, results below; opening a result shows it full width with a back button
- **Tablet and computer (720 px and wider):** two columns. Results on the left (340-420 px), the opened term on the right, so reading and scanning happen together
- Header: brand name left, three icon buttons right (Browse A-Z, Glossaries, More), same as the extension
- Browse: a sticky bar (`.tb-browsebar`) holds the glossary picker, the count, the **Add terms** menu and the A–Z letters as one row that scrolls sideways; the letter being read has `aria-current`. Headings stop below the bar (`--tb-browsebar-h`, set from its measured height). **Back to top** appears after 1.5 screens of scrolling. On wide screens (960 px and up) the heading and the bar run across the whole width (`.tb-split__top`); the list is the left column and the detail card the right one, sticky below the bar (top and height use `--tb-browsebar-h`) and scrolling inside itself
- Browse of 1,500 terms or more is windowed (`BrowseList.tsx`): blocks of 40 terms are drawn only within 1,200 px of the screen, the others are empty boxes of the height measured earlier (estimated at first), so scroll bar, headings and the A–Z jump keep working; the opened term's block is always drawn. 20,000 terms: 1,107 page elements instead of 160,280, reload to first result 0.5 s / 1.2 s / 4.3 s at normal / 4x / 8x slower CPU (was 3.5 / 10 / 18.6 s). Smaller glossaries are drawn whole
- Beside the glossary picker (Search and Browse) there is one **Add terms** menu, not two buttons: two did not fit in the narrow column and wrapped

## Components

All in `src/ui/`. Each one covers hover, focus, active, disabled and error states.

| Component | Notes |
|---|---|
| `Icon` | The shared icon set (24 x 24 grid, 2 px round stroke), always decorative (`aria-hidden`) |
| `Button` | Variants: primary (blue), secondary (outlined), danger (red outline), ghost. Optional leading icon. Label is always text |
| `IconButton` | Needs a `label`: it becomes the accessible name and a tooltip on hover and focus. Variants: on the blue header, plain |
| `SearchField` | Large rounded field with a search icon and a clear button inside. Labelled |
| `Segmented` | Two or three options as a switch (Term / Definition). Real radio buttons: arrow keys work |
| `Tag` | Domain (blue) and source (grey) pills |
| `Card` | Surface with border and radius; used for results and panels |
| `Dialog` | The browser's modal `<dialog>`: focus is trapped, Esc closes, focus returns to the button that opened it. Title, content, actions |
| `Menu` | Button that opens a list of actions; arrow keys, Esc and click-outside close it, focus returns |
| `Toast` | Short confirmation ("Copied to clipboard") announced to screen readers, disappears by itself |
| `EmptyState` | Icon, one-line title, one sentence, one action |

## Voice

- Short, plain, active: "Add a glossary", not "Glossary addition"
- Say what happens: "Delete this term" and confirm with the term's name
- Errors say what went wrong and what to do next
- Same words as the extension and the app (Glossaries, Browse A-Z, Add from file, Back up library)

## Accessibility checks

Every screen and dialog is tested with axe in light and dark (Playwright, `apps/web/tests`), and checked by keyboard. A screen reader pass (VoiceOver, NVDA) is part of the release checklist in `docs/WEB-TASKLIST.md`, section 7.
