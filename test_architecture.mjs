#!/usr/bin/env node
/**
 * Guantelete de Restricciones Arquitectónicas — app-datamaq
 *
 * Valida 5 baterías sobre `src/`:
 *   1. check_layer_dependencies  — dependencia de capas FSD
 *   2. check_no_explicit_any     — prohibición de `any` y supresiones de TS
 *   3. check_barrel_control      — `export *` solo en features/{feature}/index.ts
 *   4. check_absolute_imports    — prohibición de imports relativos entre capas
 *   5. check_no_hardcoded_secrets— cero secretos quemados en código fuente
 *
 * Salida: exit code 0 si no hay violaciones; 1 en caso contrario.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, posix, relative } from 'node:path'

const ROOT = new URL('.', import.meta.url).pathname
const SRC = join(ROOT, 'src')

/** Recolecta recursivamente archivos .ts y .vue bajo un directorio. */
function collectFiles(dir, acc = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      collectFiles(full, acc)
    } else if (/\.(ts|vue)$/.test(entry)) {
      acc.push(full)
    }
  }
  return acc
}

/** Extrae solo el bloque <script ...> de un SFC. */
function extractScript(content) {
  const match = content.match(/<script[^>]*>([\s\S]*?)<\/script>/)
  return match ? match[1] : content
}

/** Elimina comentarios de línea y de bloque para análisis de texto plano. */
function stripComments(content) {
  return content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/<!--[\s\S]*?-->/g, '')
}

/** Devuelve la lista de specifiers importados/exportados en el contenido. */
function extractSpecifiers(content) {
  const re = /(?:import|export)\s+(?:[\w\s{},*$]+?\s+from\s+)?['"]([^'"]+)['"]/g
  const out = []
  let m
  while ((m = re.exec(content)) !== null) {
    out.push(m[1])
  }
  return out
}

function classifyPath(rel) {
  if (rel.startsWith('src/shared/')) return { layer: 'shared' }
  if (rel.startsWith('src/core/')) return { layer: 'core' }
  if (rel.startsWith('src/features/')) {
    const m = rel.match(/^src\/features\/([^/]+)\//)
    return { layer: 'features', feature: m ? m[1] : null }
  }
  if (rel.startsWith('src/app/')) return { layer: 'app' }
  return { layer: 'app' }
}

function classifyTarget(p) {
  if (p.startsWith('shared/')) return { layer: 'shared' }
  if (p.startsWith('core/')) return { layer: 'core' }
  if (p.startsWith('features/')) {
    const m = p.match(/^features\/([^/]+)/)
    return { layer: 'features', feature: m ? m[1] : null }
  }
  if (p.startsWith('app/')) return { layer: 'app' }
  // Archivos raíz de src/ (App.vue, main.ts) pertenecen a la capa 'app' (bootstrap).
  return { layer: 'app' }
}

const ALLOWED = {
  shared: ['shared', 'core'],
  core: ['core', 'shared'],
  features: ['core', 'shared', 'features'],
  app: ['app', 'features', 'core', 'shared'],
}

const errors = []
const files = collectFiles(SRC)

for (const file of files) {
  const raw = readFileSync(file, 'utf8')
  const rel = relative(ROOT, file).replaceAll('\\', '/')
  const script = extractScript(raw)
  const current = classifyPath(rel)

  // Batería 2: prohibición de `any` y supresiones de TS.
  const noComments = stripComments(script)
  if (/\bany\b/.test(noComments)) {
    errors.push(`[no_explicit_any] ${rel}: uso de 'any'`)
  }
  for (const token of ['@ts-ignore', '@ts-nocheck', '@ts-expect-error', 'eslint-disable']) {
    if (noComments.includes(token)) {
      errors.push(`[no_explicit_any] ${rel}: supresión '${token}'`)
    }
  }

  // Batería 3: control de barriles `export *`.
  if (/export\s+\*/.test(script)) {
    const isFeatureBarrel = /^src\/features\/[^/]+\/index\.ts$/.test(rel)
    if (!isFeatureBarrel) {
      errors.push(`[barrel_control] ${rel}: 'export *' fuera de features/{feature}/index.ts`)
    }
  }

  // Baterías 1 y 4: imports (capas + absolutos).
  for (const spec of extractSpecifiers(script)) {
    if (spec.startsWith('.')) {
      errors.push(`[absolute_imports] ${rel}: import relativo '${spec}' (usar alias '@/')`)
      continue
    }
    if (!spec.startsWith('@/')) continue
    const targetPath = spec.slice(2)
    const target = classifyTarget(targetPath)
    const allowed = ALLOWED[current.layer]
    if (!allowed.includes(target.layer)) {
      errors.push(
        `[layer_dependencies] ${rel}: capa '${current.layer}' no puede importar '${target.layer}' (${spec})`,
      )
      continue
    }
    // Permite que la vista de perfil en 'auth' (PerfilView) monte componentes de 'perfil' (PerfilIntegracionesCard)
    const esDependenciaFeaturePermitida = current.feature === 'auth' && target.feature === 'perfil'

    if (
      current.layer === 'features' &&
      target.layer === 'features' &&
      current.feature !== target.feature &&
      !esDependenciaFeaturePermitida
    ) {
      errors.push(
        `[layer_dependencies] ${rel}: feature '${current.feature}' no puede importar de feature '${target.feature}' (${spec})`,
      )
    }
  }

  // Batería 5: secretos quemados.
  const secretPatterns = [
    /Bearer\s+[A-Za-z0-9._-]{16,}/,
    /sk-[A-Za-z0-9]{16,}/,
    /AKIA[0-9A-Z]{16}/,
    /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
    /\b(?:api[_-]?key|apikey|client[_-]?secret|private[_-]?key|access[_-]?token)\b\s*[:=]\s*['"][^'"]{8,}['"]/i,
  ]
  for (const pattern of secretPatterns) {
    if (pattern.test(noComments)) {
      errors.push(`[no_hardcoded_secrets] ${rel}: posible secreto quemado`)
      break
    }
  }
}

// Batería 6: componentes .vue sin importador. Se consideran importados los specifiers estáticos
// (`import … from`) y dinámicos (`import('…')`, p. ej. vistas cargadas por el router).
// Huérfanos conocidos (auditoría 2026-10-09). Lista EXPLÍCITA: el dueño decide para cada uno si se
// monta, se elimina o se difiere. Quitar la entrada al resolverlo; el check falla si ya tiene importador.
const EXCEPCIONES_HUERFANOS = {
  // Integraciones: SeccionIntegraciones reemplazado por PerfilIntegracionesCard (MCP + OAuth)
  'src/features/auth/components/SeccionIntegraciones.vue':
    'reemplazado por PerfilIntegracionesCard (integraciones MCP + OAuth)',
  // Balance SGE / CUSUM: iniciativa ISO 50001 aparte (spec thd-visualizacion, Dudas 5). Último commit 834c314.
  'src/features/telemetria/components/SgeBalanceEnergiaCard.vue':
    'balance SGE sin montar; decisión del dueño (iniciativa ISO 50001)',
  'src/features/telemetria/components/SgeCusumChart.vue':
    'CUSUM sin montar; decisión del dueño (iniciativa ISO 50001)',
  // Banner de penalización reactiva: sacado del dashboard en c1ee09d (2026-09-13), no registrado como decisión.
  'src/features/telemetria/components/BannerPenalizacionReactiva.vue':
    'quitado del dashboard en c1ee09d sin decisión registrada',
  // Alertas: AlertaItem/dominio de alerta se extrajeron en 82061e3; el panel no tiene montaje verificado.
  'src/features/telemetria/components/AlertsPanel.vue':
    'panel de alertas sin montaje; AlertaItem y dominio ya extraídos (82061e3)',
  // Selector de dispositivo: posible reemplazo por SelectorJerarquicoDispositivo (NO verificado).
  'src/features/telemetria/components/DeviceSelector.vue':
    'posible reemplazo por SelectorJerarquicoDispositivo (no verificado)',
  // Gráfico en vivo: posible reemplazo por PowerChart (NO verificado).
  'src/features/telemetria/components/RealtimePowerChart.vue':
    'posible reemplazo por PowerChart (no verificado)',
  // Resumen de unifilar: el unifilar se reescribió con SvgUnifilarCanvas (NO verificado el reemplazo exacto).
  'src/features/telemetria/components/UnifilarResumen.vue':
    'resumen de unifilar sin montaje; posible reemplazo por SvgUnifilarCanvas (no verificado)',
  // Energy-ML M6/M7 (máquinas inferidas): sin tarjeta de máquina que los monte (TODO.md, Energy-ML M6/M7 reabierto).
  'src/features/maquinas/components/BadgeInferida.vue':
    'Energy-ML M6/M7 sin tarjeta de máquina que lo monte',
  'src/features/maquinas/components/ModalInferenciaDetalle.vue':
    'Energy-ML M6/M7 sin tarjeta de máquina que lo monte',
}
const EXCEPCIONES_RAIZ = new Set(['src/App.vue']) // montado por main.ts, excluido explícito
const extraerSpecifiersTodos = (contenido) => [
  ...extractSpecifiers(contenido),
  ...[...contenido.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]),
]
function resolverASrc(specifier, desdeRel) {
  if (specifier.startsWith('@/')) return posix.join('src', specifier.slice(2))
  if (specifier.startsWith('.')) return posix.normalize(posix.join(dirname(desdeRel), specifier))
  return null
}
const vueImportados = new Set()
for (const file of files) {
  const rel = relative(ROOT, file).replaceAll('\\', '/')
  const contenido = stripComments(extractScript(readFileSync(file, 'utf8')))
  for (const specifier of extraerSpecifiersTodos(contenido)) {
    const destino = resolverASrc(specifier, rel)
    if (destino) vueImportados.add(destino)
  }
}
for (const file of files) {
  const rel = relative(ROOT, file).replaceAll('\\', '/')
  if (!rel.endsWith('.vue') || EXCEPCIONES_RAIZ.has(rel) || vueImportados.has(rel)) continue
  if (rel in EXCEPCIONES_HUERFANOS) continue
  errors.push(`[componente_sin_importador] ${rel}: ningún archivo de src/ lo importa`)
}
for (const rel of Object.keys(EXCEPCIONES_HUERFANOS)) {
  if (vueImportados.has(rel)) {
    errors.push(
      `[excepcion_obsoleta] ${rel}: ya tiene importador; quitarla de EXCEPCIONES_HUERFANOS`,
    )
  }
}

if (errors.length > 0) {
  console.error(`❌ Guantelete fallido: ${errors.length} violación(es)`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}

console.log(`✅ Guantelete de arquitectura superado (${files.length} archivos verificados)`)
