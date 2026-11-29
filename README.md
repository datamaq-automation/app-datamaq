# app-datamaq — Telemetría Industrial WebApp (SPA)

Frontend puro (SPA) que consume el backend `datamaq-telemetry` mediante HTTP REST + WebSocket. Sin SSR ni backend embebido.

## Stack

- **Lenguaje:** TypeScript 5.x (modo estricto)
- **Framework UI:** Vue 3 (Composition API, `<script setup lang="ts">`)
- **Bundler:** Vite 5+ · **Estilos:** Tailwind CSS v4 · **Estado:** Pinia
- **Enrutamiento:** Vue Router 4 · **HTTP:** Axios · **Validación:** Zod
- **Testing:** Vitest + Vue Test Utils (unit/component) + Playwright (E2E)

## Requisitos

- Node.js ≥ 20 · npm ≥ 10
- Backend `datamaq-telemetry` disponible (dev default `http://localhost:8000`)

## Instalación y desarrollo

```bash
npm install
cp .env.example .env.local   # ajustar VITE_API_URL / VITE_WS_URL si aplica
npm run dev                  # http://localhost:5173
```

## Guantelete de calidad

```bash
npm run lint              # ESLint
npm run type-check        # vue-tsc --noEmit
npm run format:check      # Prettier
node test_architecture.mjs # 5 baterías de arquitectura
npm run test:coverage     # Vitest + cobertura >= 85%
npm run test:e2e          # Playwright (no está en el gauntlet)
```

El gate que corre automáticamente es el hook `.husky/pre-push` (`npm run gauntlet`,
instalado por `npm install` vía el script `prepare`) — bloquea el push si falla. El gauntlet
es lint, type-check, format:check, test:architecture, test:coverage y build; `ci.yml` ejecuta
el mismo gauntlet en PR a `main`. Atajo manual: `./scripts/pre-push.sh` (lint, tipos, formato, arquitectura y cobertura,
sin build) o `./scripts/ci.sh` (lo anterior más E2E).

## Estructura

Feature-Sliced Design: `app/` (orquestación) → `features/` (negocio: auth, telemetria, maquinas, cargas, unifilar) → `core/` (lógica pura: schemas Zod, types, HTTP, WS) → `shared/` (UI reutilizable, utils, config).

## Documentación y Contratos de Integración

- **Historial de Cambios y Versiones:** [`CHANGELOG.md`](./CHANGELOG.md).
- **Especificación del Sistema (SSOT):** [`spec.md`](./spec.md) (v1.8.0).
- **Convenciones y Arquitectura:** [`CONVENTIONS.md`](./CONVENTIONS.md) y [`AGENTS.md`](./AGENTS.md).
- **Directorio de Documentación Técnica:** [`docs/README.md`](./docs/README.md) (Contratos de API, analítica de potencia, dimensionamiento de capacitores y delegaciones al backend).

## Licencia

El código se publica bajo la **GNU Affero General Public License v3.0 o posterior** (`AGPL-3.0-or-later`, ver
[`LICENSE`](./LICENSE)). Si ofrecés una versión modificada como servicio en red, la AGPL te obliga a ofrecer su código
fuente a quienes la usan.

Las marcas DataMaq y SYNCO y sus logos no están cubiertos por la licencia: ver [`TRADEMARKS.md`](./TRADEMARKS.md).
