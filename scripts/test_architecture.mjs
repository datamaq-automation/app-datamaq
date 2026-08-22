#!/usr/bin/env node

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const root = resolve(process.cwd())
const srcDir = join(root, 'src')

const layerDirs = ['shared', 'core', 'features', 'app']
const layerOrder = { shared: 0, core: 1, features: 2, app: 3 }

const errors = []

function walk(dir, base = '') {
  const entries = readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(fullPath, join(base, entry.name))
    } else if (entry.isFile() && /\.(ts|vue|mjs|js)$/.test(entry.name)) {
      checkFile(fullPath, base)
    }
  }
}

function checkFile(filePath, base) {
  const content = readFileSync(filePath, 'utf8')
  const rel = relative(srcDir, filePath)
  const layer = rel.split('/')[0]

  // 1. Check for any usage
  if (/\bany\b/.test(content)) {
    errors.push(`${rel}: contains 'any'`)
  }

  // 2. Check for @ts-ignore, @ts-nocheck, @ts-expect-error
  if (/@ts-(ignore|nocheck|expect-error)/.test(content)) {
    errors.push(`${rel}: contains TypeScript suppression comment`)
  }

  // 3. Check for relative imports between layers
  const importRegex = /from\s+['"](\.[^'"]+)['"]/g
  let match
  while ((match = importRegex.exec(content)) !== null) {
    const importPath = match[1]
    const resolvedPath = resolve(filePath, '..', importPath)
    const resolvedRel = relative(srcDir, resolvedPath)
    const targetLayer = resolvedRel.split('/')[0]

    if (layerDirs.includes(targetLayer) && layerDirs.includes(layer)) {
      if (layerOrder[targetLayer] > layerOrder[layer]) {
        errors.push(`${rel}: imports from higher layer '${targetLayer}' (${importPath})`)
      }
    }
  }

  // 4. Check for relative imports (should use @/)
  if (/from\s+['"]\.\.?\//.test(content)) {
    errors.push(`${rel}: uses relative import (should use @/)`)
  }

  // 5. Check for secrets (simple heuristic)
  const secretPatterns = [
    /(api[_-]?key|password|secret|token)\s*[:=]\s*['"][^'"]+['"]/i,
    /sk-[a-zA-Z0-9]{20,}/,
    /AKIA[0-9A-Z]{16}/,
  ]
  for (const pattern of secretPatterns) {
    if (pattern.test(content)) {
      errors.push(`${rel}: possible secret found`)
      break
    }
  }

  // 6. Check barrel exports in non-feature index.ts
  if (rel.endsWith('index.ts') && !rel.startsWith('features/')) {
    if (/export\s+\*\s+from/.test(content)) {
      errors.push(`${rel}: uses export * (only allowed in features/index.ts)`)
    }
  }
}

// Walk through src directory
if (statSync(srcDir).isDirectory()) {
  walk(srcDir)
}

if (errors.length > 0) {
  console.error('Architecture violations found:')
  for (const err of errors) {
    console.error(`  - ${err}`)
  }
  process.exit(1)
} else {
  console.log('Architecture checks passed.')
  process.exit(0)
}
