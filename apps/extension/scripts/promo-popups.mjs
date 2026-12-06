// Real screenshots of the popup for the promo images, so they always show the current look.
// Needs the dev server on :5173 (the promo scripts start it).
const S1 = 'promo-bio', S2 = 'promo-ai'
const src = (id, name, n) => ({ id, name, type: 'file', url: null, termCount: n, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false, author: null, authorUrl: null })
const t = (sid, i, term, fullForm, definition, domain) => ({ id: `${sid}_${i}`, term, fullForm, definition, domain, sourceReference: null, aliases: [], sourceId: sid })

const BIO = [
  t(S1, 0, 'PCR', 'Polymerase Chain Reaction', 'Amplifies a specific segment of DNA, enabling detection of pathogens from a tiny sample.', 'Molecular Biology'),
  t(S1, 1, 'qPCR', 'Quantitative PCR', 'Measures DNA or RNA quantity in real time using fluorescent reporters.', 'Molecular Biology'),
  t(S1, 2, 'ddPCR', 'Droplet Digital PCR', 'Absolute quantification of nucleic acids without a standard curve.', 'Molecular Biology'),
]
const AI = [
  t(S2, 0, 'Transformer', null, 'Neural network architecture using self-attention. Foundation of virtually all modern LLMs.', 'LLMs'),
  t(S2, 1, 'Transfer learning', null, 'Reusing a model trained on one task as the starting point for another.', 'Training'),
  t(S2, 2, 'Training', null, 'Adjusting a model\'s parameters on data so it learns the task.', 'Training'),
]

async function capture(browser, { dark, source, terms, query, height }) {
  const ctx = await browser.newContext({ viewport: { width: 360, height }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' })
  const page = await ctx.newPage()
  await page.addInitScript(({ source, terms }) => {
    localStorage.setItem('__termbox_termbox_sources', JSON.stringify([source]))
    localStorage.setItem(`__termbox_termbox_terms_${source.id}`, JSON.stringify(terms))
    localStorage.setItem('__termbox_termbox_prefs', JSON.stringify({ activeSourceId: source.id }))
  }, { source, terms })
  await page.goto('http://localhost:5173/popup.html?noinit')
  await page.getByPlaceholder('Search terms…').fill(query)
  await page.waitForSelector('ul li')
  await page.getByPlaceholder('Search terms…').blur()
  await page.mouse.move(0, 0)
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 360, height } })
  await ctx.close()
  return `data:image/png;base64,${png.toString('base64')}`
}

// → { light, dark } as data URIs, each 360 wide (shown at any width in the HTML)
export async function popupShots(browser, height = 440) {
  return {
    light: await capture(browser, { dark: false, source: src(S1, 'Biotest Diagnostics', 3), terms: BIO, query: 'pcr', height }),
    dark: await capture(browser, { dark: true, source: src(S2, 'AI / ML', 3), terms: AI, query: 'tra', height }),
    height,
  }
}
