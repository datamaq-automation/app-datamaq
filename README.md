# app-datamaq — Telemetría Industrial WebApp (SPA)

Frontend puro (SPA) que consume el backend `datamaq-telemetry` mediante HTTP REST + WebSocket. Sin SSR ni backend embebido.

## Stack

- **Lenguaje:** TypeScript 5.x (modo estricto)
- **Framework UI:** Vue 3 (Composition API, `<script setup lang="ts">`)
- **Bundler:** Vite 5+ · **Estilos:** Tailwind CSS v4 · **Estado:** Pinia
- **Enrutamiento:** Vue Router 4 · **HTTP:** Axios · **Validación:** Zod
- **Testing:** Vitest + Vue Test Utils (unit/component) + Playwright (E2E)

## Requisitos

- Node.js ≥ 20 y npm ≥ 10.

## Instalación

```bash
npm ci
npm run build   # genera dist/
npm run dev     # http://localhost:5173
```

Instalar, compilar, levantar el servidor de desarrollo y pasar el guantelete no requiere backend,
credenciales ni archivos de entorno.

## Qué requiere un backend

La aplicación es solo la interfaz: usuarios, plantas, equipos y mediciones vienen de la API de
`datamaq-telemetry`, un servicio separado que no forma parte de este repositorio y hoy no está
publicado.

Sin una API compatible solo se pueden abrir las pantallas de inicio de sesión y de restablecimiento de
contraseña; el resto exige una sesión. No hay modo de demostración ni datos de ejemplo. Los tests
simulan las respuestas del backend.

El contrato que la interfaz espera está en [`docs/contratos-api.md`](./docs/contratos-api.md).

### Apuntar a tu API

El servidor de desarrollo reenvía `/api` y `/ws` a `http://localhost:8000`. Para usar otra dirección:

```bash
cp .env.example .env.local   # .env.local no se versiona
# editar VITE_LOCAL_API_URL y VITE_LOCAL_WS_URL, con VITE_BACKEND_TARGET=local
```

En un build, la interfaz usa por defecto el mismo origen (`/api` y `/ws/live`). Si la API vive en otro
dominio, definir `VITE_API_URL` y `VITE_WS_URL` al compilar.

## Guantelete de calidad

```bash
npm run gauntlet   # lint, tipos, formato, arquitectura, licencias, cobertura (≥ 85 %) y build
npm run test:e2e   # Playwright; no forma parte del guantelete
```

El hook `.husky/pre-push` (instalado por `npm ci` mediante el script `prepare`) corre los controles
rápidos: arquitectura, formato, lint, tipos y los tests relacionados con lo tocado. Bloquea el push si
algo falla. La suite completa, la cobertura, las licencias y el build de las dos marcas corren en el CI
(`ci.yml`), en los PR hacia `develop` y `main` y después de cada merge, junto con la búsqueda de secretos.

## Estructura

Feature-Sliced Design: `app/` (orquestación) → `features/` (negocio: auth, telemetria, maquinas, cargas, unifilar) → `core/` (lógica pura: schemas Zod, types, HTTP, WS) → `shared/` (UI reutilizable, utils, config).

## Documentación y Contratos de Integración

- **Historial de Cambios y Versiones:** [`CHANGELOG.md`](./CHANGELOG.md).
- **Especificación del Sistema (SSOT):** [`spec.md`](./spec.md).
- **Convenciones y Arquitectura:** [`CONVENTIONS.md`](./CONVENTIONS.md) y [`AGENTS.md`](./AGENTS.md).
- **Cómo funciona hoy:** [`docs/`](./docs/README.md) (contratos de API, parámetros de URL, reglas vigentes y despliegue).
- **En construcción:** [`specs/`](./specs/README.md).

## Contribuir y seguridad

- **Aportes externos:** se aceptan Pull Requests hacia `develop` siguiendo [`CONTRIBUTING.md`](./CONTRIBUTING.md) y con firma DCO obligatoria (`git commit -s` / `Signed-off-by`).
- **Seguridad:** para reportar vulnerabilidades en privado, ver [`SECURITY.md`](./SECURITY.md).

## Licencia

El código se publica bajo la **GNU Affero General Public License v3.0 o posterior** (`AGPL-3.0-or-later`, ver
[`LICENSE`](./LICENSE)). Si ofrecés una versión modificada como servicio en red, la AGPL te obliga a ofrecer su código
fuente a quienes la usan.

Las marcas DataMaq y SYNCO y sus logos no están cubiertos por la licencia: ver [`TRADEMARKS.md`](./TRADEMARKS.md).
