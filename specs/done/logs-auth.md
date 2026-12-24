# Spec 5 — Observabilidad de autenticación (logs estructurados)

**Estado:** terminada

> **Estado al escribirla:** Implementado (histórico) — spec original; el contrato vigente vive en docs/contratos-api.md.
> **Alcance:** solo frontend (`app-datamaq`). No se modifica `datamaq-telemetry`.

## 1. Objetivo y Contexto

Registrar con contexto accionable los fallos de autenticación observados en consola (`404 POST /api/auth/guest`, `401 POST /api/auth/login`) para correlacionarlos con el backend y emitir un mensaje de coordinación con certezas y dudas.

La SPA no cambia su comportamiento de auth: los logs son observabilidad, no control de flujo.

Límites:

- No se loguean credenciales ni tokens.
- Éxito de login/invitado y casos esperados (cierre fallido, restauración anónima) van a nivel `info`; los fallos a nivel `error`.

## 2. Dominio y Puertos

### Util nuevo `src/shared/utils/logger.ts`

- `logError(contexto: string, metadatos?: Record<string, unknown>): void` → `console.error('[datamaq]', contexto, metadatos ?? {})`.
- `logInfo(contexto: string, metadatos?: Record<string, unknown>): void` → `console.info('[datamaq]', contexto, metadatos ?? {})`.

## 3. Casos de Uso (puntos de instrumentación)

### `src/core/http/client.ts` (interceptor)

Antes del `Promise.reject(new ApiError(...))`:

```ts
logError('http:error', {
  endpoint: error.config?.url,
  metodo: error.config?.method,
  status,
  detalle: message,
  request_id: requestId,
  retry_after: retryAfterSegundos,
})
```

### `src/features/auth/composables/useLogin.ts`

- `iniciarSesion` éxito → `logInfo('auth:login:ok', { usuario })`; fallo → `logError('auth:login:fallo', metadatosDeError(e))`.
- `entrarComoInvitado` éxito → `logInfo('auth:invitado:ok')`; fallo → `logError('auth:invitado:fallo', metadatosDeError(e))`.
- `cerrarSesion` fallo → `logInfo('auth:logout:fallo', metadatosDeError(e))` (esperado si la cookie venció).

Helper `metadatosDeError(error: unknown): Record<string, unknown>`:

- `ApiError` → `{ status: error.status, detalle: error.message }`.
- resto → `{ detalle: error instanceof Error ? error.message : String(error) }`.

### `src/features/auth/services/restaurarSesion.ts`

catch → `logInfo('auth:restauracion:anonimo')` (el 401 real ya lo loguea el interceptor).

### `src/main.ts`

Listener `auth:unauthorized` → `logInfo('auth:unauthorized', { ruta: router.currentRoute.value.name })`.

## 4. Matriz de Pruebas (RED Suite)

### `tests/unit/logger.test.ts` (nuevo)

- `logError` llama `console.error` con `[datamaq]`, contexto y metadatos.
- `logError` sin metadatos usa `{}`.
- `logInfo` llama `console.info` con `[datamaq]`, contexto y metadatos.

### `tests/unit/client.test.ts` (ampliar)

- Fallo 404 → `logError('http:error', …)` con `endpoint`, `metodo`, `status`, `detalle`.

### `tests/unit/useLogin.test.ts` (ampliar)

- Login fallido 401 → `auth:login:fallo` (status 401).
- Invitado fallido 404 → `auth:invitado:fallo` (status 404).
- Login éxito → `auth:login:ok` (usuario).
- Invitado éxito → `auth:invitado:ok`.
- Logout fallido → `auth:logout:fallo` (info, status 401).

### `tests/unit/restaurarSesion.test.ts` (ampliar)

- `/me` rechaza → `logInfo('auth:restauracion:anonimo')`.

## 5. Criterios del Gauntlet

- `./scripts/pre-push.sh` termina con exit code 0.
- ESLint, `vue-tsc --noEmit`, Prettier, `test_architecture.mjs` superados.
- Cobertura global `>= 85%`.

## 6. Refinamiento (5b) — evento `auth:unauthorized`

El interceptor de `client.ts` dispara `auth:unauthorized` solo ante 401 de endpoints
autenticados (sesión expirada). Quedan **excluidos** del dispatch los endpoints de
autenticación explícita `/api/v1/auth/login` y `/api/v1/auth/guest`, donde un 401 significa
"credenciales inválidas" o límite alcanzado, no sesión expirada.

Regla de implementación:

```ts
if (status === 401) {
  const url = error.config?.url ?? ''
  const esEndpointAuth = url === '/api/v1/auth/login' || url === '/api/v1/auth/guest'
  if (!esEndpointAuth) {
    window.dispatchEvent(new CustomEvent('auth:unauthorized'))
  }
}
```

Matriz de pruebas (ampliar `tests/unit/client.test.ts`):

- 401 en `/api/v1/auth/login` → **no** dispara `auth:unauthorized`.
- 401 en `/api/v1/auth/guest` → **no** dispara `auth:unauthorized`.
- (El test existente de 401 sin `config.url` sigue disparando el evento.)
