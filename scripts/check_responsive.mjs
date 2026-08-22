#!/usr/bin/env node

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const root = resolve(process.cwd())
const srcDir = join(root, 'src')
const errors = []

function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(fullPath)
    } else if (entry.isFile() && /\.vue$/.test(entry.name)) {
      checkVueFile(fullPath)
    }
  }
}

function checkVueFile(filePath) {
  const content = readFileSync(filePath, 'utf8')
  const rel = relative(srcDir, filePath)

  // 1. Detectar tablas sin overflow-x-auto
  if (/<table/.test(content) && !/overflow-x-auto/.test(content)) {
    errors.push(`${rel}: tabla sin overflow-x-auto (puede desbordar en móvil)`)
  }

  // 2. Detectar grid-cols-3 sin breakpoint en móvil
  if (/grid-cols-3/.test(content) && !/sm:grid-cols-3/.test(content)) {
    errors.push(`${rel}: grid-cols-3 sin sm:grid-cols-3 (columnas muy estrechas en móvil)`)
  }

  // 3. Detectar min-h-screen (permite scroll vertical)
  if (/min-h-screen/.test(content)) {
    errors.push(`${rel}: usa min-h-screen (permite scroll vertical en móvil)`)
  }

  // 4. Detectar contenedores sin w-full en móvil
  if (/<select/.test(content) && !/w-full/.test(content)) {
    errors.push(`${rel}: <select> sin w-full (no ocupa todo el ancho en móvil)`)
  }
}

walk(srcDir)

if (errors.length > 0) {
  console.error('Problemas responsive detectados:')
  for (const err of errors) {
    console.error(`  - ${err}`)
  }
  process.exit(1)
} else {
  console.log('Responsive checks passed.')
  process.exit(0)
}
