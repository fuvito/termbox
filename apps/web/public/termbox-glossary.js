/*
 * <termbox-glossary>: a searchable glossary on any web page. Part of TermBox (https://fuatyazar.com/termbox, MIT).
 *
 *   <script src="https://fuatyazar.com/termbox/web/termbox-glossary.js" defer></script>
 *   <termbox-glossary src="https://example.com/glossary.csv"></termbox-glossary>
 *
 * Attributes (all but src are optional):
 *   src    the https address of a CSV or JSON glossary; its server must allow other sites to read it (CORS)
 *   theme  light, dark or auto (the default: follows the visitor's setting)
 *   lang   en, de, es, fr, ja, ko, pt, rw, sw, tr, vi or zh (default en)
 *   view   search (default) or browse, what is shown first
 *   height a CSS length, such as 520px (default) or 80vh
 *   label  the name screen readers announce for the frame (default "Glossary search")
 *
 * The element only holds a frame of the TermBox embed page. The glossary is searched in that frame:
 * nothing is stored, no cookies are set, and the page that hosts the element cannot read what is in it.
 * This is a plain script on purpose (not a module), so it loads from any page without extra headers.
 */
;(function () {
  'use strict'
  if (typeof window === 'undefined' || !window.customElements || window.customElements.get('termbox-glossary')) return

  // The embed page lives next to this script, so a copy hosted elsewhere (or a test server) keeps working.
  const script = document.currentScript
  const here = script && script.src ? script.src : 'https://fuatyazar.com/termbox/web/termbox-glossary.js'
  const EMBED = here.replace(/[^/]*$/, '') + 'embed.html'

  const STYLE =
    ':host{display:block;max-width:100%}' +
    ':host([hidden]){display:none}' +
    'iframe{display:block;box-sizing:border-box;width:100%;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color-scheme:normal}'

  class TermBoxGlossary extends HTMLElement {
    static get observedAttributes() {
      return ['src', 'theme', 'lang', 'view', 'height', 'label']
    }

    connectedCallback() {
      if (!this._frame) {
        const root = this.attachShadow({ mode: 'open' })
        const style = document.createElement('style')
        style.textContent = STYLE
        const frame = document.createElement('iframe')
        frame.setAttribute('loading', 'lazy')
        frame.setAttribute('referrerpolicy', 'no-referrer')
        // lets the Copy button write to the visitor's clipboard from inside the frame
        frame.setAttribute('allow', 'clipboard-write')
        root.appendChild(style)
        root.appendChild(frame)
        this._frame = frame
      }
      this._render()
    }

    attributeChangedCallback() {
      if (this._frame) this._render()
    }

    _render() {
      const src = (this.getAttribute('src') || '').trim()
      const params = []
      if (src) params.push('src=' + encodeURIComponent(src))
      const theme = this.getAttribute('theme')
      if (theme === 'light' || theme === 'dark' || theme === 'auto') params.push('theme=' + theme)
      const lang = (this.getAttribute('lang') || '').toLowerCase()
      if (/^[a-z]{2}$/.test(lang)) params.push('lang=' + lang)
      if (this.getAttribute('view') === 'browse') params.push('view=browse')
      const url = EMBED + (params.length ? '?' + params.join('&') : '')
      // only reload the frame when something that matters changed (not when an unrelated attribute is set)
      if (this._frame.getAttribute('src') !== url) this._frame.setAttribute('src', url)
      this._frame.setAttribute('title', this.getAttribute('label') || 'Glossary search')
      const height = this.getAttribute('height')
      this._frame.style.height = height && /^[0-9.]+(px|vh|rem|em|%)$/.test(height) ? height : '520px'
    }
  }

  window.customElements.define('termbox-glossary', TermBoxGlossary)
})()
