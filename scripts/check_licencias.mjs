#!/usr/bin/env node
// Audita que las dependencias de producción (las que se distribuyen en el bundle) tengan una licencia
// compatible con la AGPL-3.0-or-later del proyecto. Lee package-lock.json, así no depende de
// node_modules ni de herramientas externas. Las dependencias de desarrollo no se distribuyen y se
// ignoran. Uso: node scripts/check_licencias.mjs [ruta/package-lock.json]
import { readFileSync } from 'node:fs'

// Permisivas o copyleft débil compatibles con la AGPL-3.0 (lista de la FSF).
const PERMITIDAS = new Set([
  '0BSD',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC0-1.0',
  'ISC',
  'MIT',
  'MIT-0',
  'MPL-2.0',
  'Unlicense',
  'Zlib',
])

function esPermitida(expresion) {
  if (!expresion) return false
  const limpia = expresion.replace(/[()]/g, '').trim()
  if (limpia.includes(' AND ')) return limpia.split(' AND ').every((l) => PERMITIDAS.has(l.trim()))
  return limpia.split(' OR ').some((l) => PERMITIDAS.has(l.trim()))
}

const ruta = process.argv[2] ?? 'package-lock.json'
const { packages } = JSON.parse(readFileSync(ruta, 'utf8'))

const produccion = Object.entries(packages).filter(
  ([clave, paquete]) => clave !== '' && !paquete.dev && !paquete.devOptional,
)
const rechazadas = produccion
  .filter(([, paquete]) => !esPermitida(paquete.license))
  .map(([clave, paquete]) => {
    const nombre = clave.slice(clave.lastIndexOf('node_modules/') + 'node_modules/'.length)
    return `${nombre}@${paquete.version}: ${paquete.license ?? 'sin licencia declarada'}`
  })

if (rechazadas.length > 0) {
  console.error('Licencias de producción no compatibles con AGPL-3.0-or-later:')
  for (const linea of rechazadas) console.error(`  - ${linea}`)
  process.exit(1)
}
console.log(
  `Licencias OK: ${produccion.length} dependencias de producción compatibles con AGPL-3.0-or-later.`,
)
