# Spec 6 — Indicador de versión del frontend (build)

**Estado:** terminada

> **Estado al escribirla:** Implementado (histórico) — spec original; el contrato vigente vive en docs/contratos-api.md.
> **Alcance:** solo frontend (`app-datamaq`). No se modifica `datamaq-telemetry`.

## 1. Objetivo y Contexto

Mostrar abajo a la derecha la versión del build desplegado para saber, sin adivinar, si un deploy llegó a producción. Resuelve el problema de "no veo cambios" tras un deploy manual.

La versión se compone de:

- `version`: SHA corto de git (`git rev-parse --short HEAD`) inyectado en build.
- `fechaBuild`: fecha ISO de construcción (`new Date().toISOString()`).

Límites:

- No se muestran secretos ni datos de sesión.
- En desarrollo/tests (sin build), se degrada a `dev` (versión) y `''` (fecha).

## 2. Dominio y Puertos

### Util nuevo `src/shared/utils/version.ts`

- `interface VersionApp { version: string; fechaBuild: string }`.
- `obtenerVersion(): VersionApp` lee los globales de build con fallback.

Globals declarados en el mismo módulo:

```ts
declare const __APP_VERSION__: string | undefined
declare const __APP_BUILD_DATE__: string | undefined
```

### Componente nuevo `src/shared/ui/VersionBadge.vue`

- Props opcionales: `version?: string`, `fechaBuild?: string`.
- Sin props usa `obtenerVersion()`.
- Badge fijo abajo a la derecha (`fixed bottom-2 right-2 z-50`), texto `build {version}` y `title` con la fecha.

## 3. Casos de Uso

- `App.vue` monta `<VersionBadge />` dentro del shell, visible en todas las rutas (incluido login).

## 4. Matriz de Pruebas (RED Suite)

### `tests/unit/version.test.ts` (nuevo)

- Sin globals → `{ version: 'dev', fechaBuild: '' }`.
- Con `vi.stubGlobal('__APP_VERSION__', 'abc1234')` → `version === 'abc1234'`.
- Con `vi.stubGlobal('__APP_BUILD_DATE__', '2026-08-17T00:00:00.000Z')` → `fechaBuild === '...'`.
- Las claves devueltas son `string`.

### `tests/component/VersionBadge.spec.ts` (nuevo)

- Renderiza `build abc1234` cuando `version="abc1234"`.
- Sin props renderiza `build dev` (fallback).
- `title` = `fechaBuild` cuando se pasa.
- Tiene clase `fixed` (posicionamiento global).

### `tests/component/App.spec.ts` (ampliar)

- App renderiza el badge de versión (`.version-badge`).

## 5. Criterios del Gauntlet

- `./scripts/pre-push.sh` termina con exit code 0.
- ESLint, `vue-tsc --noEmit`, Prettier, `test_architecture.mjs` superados.
- Cobertura global `>= 85%`.
