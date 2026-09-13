#!/usr/bin/env node
/**
 * Genera los íconos PNG maskable de la PWA (Fase 0 del plan Android) a partir
 * de scripts/assets/pwa-icon.svg. Play Store / Lighthouse exigen raster —el
 * SVG no alcanza como ícono adaptativo—, así que este script rasteriza en
 * las dos resoluciones que pide el manifest (192 y 512).
 *
 * Uso: npm run icons:generate
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { Resvg } from '@resvg/resvg-js'

const ROOT = dirname(fileURLToPath(import.meta.url)) + '/..'
const SVG_PATH = join(ROOT, 'scripts/assets/pwa-icon.svg')
const OUT_DIR = join(ROOT, 'public/icons')

const TAMANOS = [192, 512]

function generar() {
  const svg = readFileSync(SVG_PATH, 'utf-8')
  mkdirSync(OUT_DIR, { recursive: true })

  for (const size of TAMANOS) {
    const resvg = new Resvg(svg, {
      fitTo: { mode: 'width', value: size },
    })
    const png = resvg.render().asPng()
    const destino = join(OUT_DIR, `pwa-${size}.png`)
    writeFileSync(destino, png)
    console.log(`✓ ${destino} (${size}x${size})`)
  }
}

generar()
