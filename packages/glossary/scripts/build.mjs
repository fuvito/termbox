// The component has one source: apps/web/public/termbox-glossary.js (it is also served from
// fuatyazar.com). This copies it into the package and prints the Subresource Integrity value to put
// in a <script integrity="..."> for this exact version.
import { createHash } from 'node:crypto'
import { copyFileSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const from = resolve(here, '../../../apps/web/public/termbox-glossary.js')
const to = resolve(here, '../termbox-glossary.js')
copyFileSync(from, to)
const sri = `sha384-${createHash('sha384').update(readFileSync(to)).digest('base64')}`
console.log(`termbox-glossary.js copied (${readFileSync(to).length} bytes)\nintegrity="${sri}"`)
