# @termbox/glossary

`<termbox-glossary>`: put a searchable glossary on any web page. One small script (about 4 kB), no build step, no tracking.

```html
<script src="https://cdn.jsdelivr.net/npm/@termbox/glossary@1/termbox-glossary.js" defer></script>
<termbox-glossary src="https://example.com/glossary.csv"></termbox-glossary>
```

`src` is the https address of a CSV or JSON glossary. Its server must allow other websites to read it (CORS). The CSV needs `term` and `definition` columns; `full_form`, `domain`, `source_reference` and `aliases` (separated by `;`) are optional. See the [guide](https://github.com/fuvito/termbox/blob/main/USER-GUIDE.md).

## Where to load it from

| Source | Example |
|---|---|
| jsDelivr (npm) | `https://cdn.jsdelivr.net/npm/@termbox/glossary@1/termbox-glossary.js` |
| unpkg (npm) | `https://unpkg.com/@termbox/glossary@1/termbox-glossary.js` |
| TermBox | `https://www.fuatyazar.com/termbox/web/termbox-glossary.js` |
| Your bundler | `import '@termbox/glossary'` |

Pin an exact version (`@1.0.0`) and add `integrity` and `crossorigin="anonymous"` if you want the browser to refuse a changed file. `npm run build` in this package prints the integrity value for the version in the repository, and jsDelivr shows it on the file's page.

The script is only the wrapper. The glossary itself is searched in a frame that always comes from `https://www.fuatyazar.com/termbox/web/embed.html`, wherever the script is loaded from. That page carries the security headers that let it be framed, and it is how fixes reach every site without them changing a thing. If you host TermBox yourself, add `data-embed="https://your-site.example/termbox/web/embed.html"` to the script tag.

When the script comes from a CDN, visitors' browsers contact that CDN as well as `fuatyazar.com`. Loading it from `fuatyazar.com` keeps that to one address.

## Attributes

| Attribute | Meaning |
|---|---|
| `src` | https address of the glossary file (required) |
| `theme` | `light`, `dark` or `auto` (default: follows the visitor's setting) |
| `lang` | `en`, `de`, `es`, `fr`, `ja`, `ko`, `pt`, `rw`, `sw`, `tr`, `vi` or `zh` (default `en`) |
| `view` | `search` (default) or `browse` (A to Z) |
| `height` | a CSS length such as `520px` (default) or `80vh` |
| `label` | the name screen readers announce for the frame |

Nothing is stored and no cookies are set. The page that hosts the element cannot read what is in the frame.

MIT licence. Part of [TermBox](https://fuatyazar.com/termbox).
