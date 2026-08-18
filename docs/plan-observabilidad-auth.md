# Plan: Observabilidad de Autenticación en Producción (`app-datamaq`)

> **Fecha:** 2026-08-18
> **Estado:** Fase B ejecutada (frontend) · Fases A y C pendientes (backend)
> **Autor:** `agente-plan`
> **Dominios:** frontend `app.datamaq.com.ar` · backend `api.datamaq.com.ar`

## 1. Síntomas observados (consola del navegador)

| Log                                                                | Endpoint               | Estado                   |
| :----------------------------------------------------------------- | :--------------------- | :----------------------- |
| `Content-Security-Policy` Report-Only sin `report-uri`/`report-to` | —                      | aviso benigno            |
| `[datamaq] http:error`                                             | `GET /api/auth/me`     | 404                      |
| `[datamaq] auth:restauracion:anonimo`                              | —                      | enmascara el 404         |
| `[datamaq] http:error`                                             | `POST /api/auth/guest` | 404                      |
| `[datamaq] auth:invitado:fallo`                                    | `POST /api/auth/guest` | `{status: 404}`          |
| `[datamaq] auth:login:ok`                                          | `POST /api/auth/login` | 200 (usuario `invitado`) |

## 2. Diagnóstico por capa

| Capa                                                                | Estado                  | Evidencia                                                                                               |
| :------------------------------------------------------------------ | :---------------------- | :------------------------------------------------------------------------------------------------------ |
| **Proxy nginx** (`app.datamaq.com.ar/api/*` → `api.datamaq.com.ar`) | ✅ Funciona             | `POST /api/auth/login` → 200. Si el proxy no existiera, el login también daría 404.                     |
| **Backend desplegado** (`api.datamaq.com.ar`)                       | ❌ Desactualizado       | `GET /api/auth/me` y `POST /api/auth/guest` → 404; endpoints presentes en `main` local, no desplegados. |
| **Frontend** (`app.datamaq.com.ar`)                                 | ⚠️ Observabilidad pobre | `restaurarSesion.ts:15-18` enmascara el 404 como `auth:restauracion:anonimo`.                           |
| **CSP**                                                             | ℹ️ Benigno              | `Report-Only` sin destino de reporte; no bloquea ni informa.                                            |

## 3. Causa raíz

El VPS se actualiza con `git pull --ff-only` vía `scripts/deploy-server.sh` (deploy manual; sin GitHub Actions). Los commits con D-01/D-04 están en `main` local pero **nunca se desplegaron**:

| Commit    | Fecha            | Contenido                                                |
| :-------- | :--------------- | :------------------------------------------------------- |
| `d6b3ba2` | 2026-08-17 22:23 | `GET /api/auth/me` + DTOs (D-01)                         |
| `4794afa` | 2026-08-17 23:25 | `POST /api/auth/guest` + permisos por rol (D-04 + D-04b) |
| `a3bf474` | 2026-08-17 23:48 | Refactor auth/guest                                      |

El log `auth:login:ok {usuario: "invitado"}` confirma que el usuario escribió `invitado` en el formulario y **el login sí pasó** (seed de invitado presente en producción); solo faltan `/me` y `/guest`.

## 4. Fase A — Backend: desplegar `main` en `api.datamaq.com.ar`

> **Responsable:** CEO / devops (fuera del alcance del builder frontend).

1. Verificar en el VPS que `git rev-parse HEAD` < `d6b3ba2`.
2. Ejecutar `scripts/deploy-server.sh` (requiere `scripts/.env.deploy` con `DEPLOY_SSH_HOST`, `DEPLOY_REMOTE_DIR`, `DEPLOY_SERVICE_NAME`; incluye health-check y rollback automático).
3. Smoke test:
   - `curl -i https://api.datamaq.com.ar/api/auth/me` → esperar `401` (endpoint existe, sin cookie).
   - `curl -i -X POST https://api.datamaq.com.ar/api/auth/guest` → esperar `200` + `Set-Cookie: datamaq_token`.
4. Recargar `app.datamaq.com.ar` → los 404 de `/me` y `/guest` deben desaparecer.

## 5. Fase B — Frontend: observabilidad en consola

> **Responsable:** `agente-plan` (spec + tests RED) → `agente-builder` (GREEN). Gate SDD: actualizar `spec.md` antes de tocar `src/`.

### 5.1 Cambios propuestos en `src/`

| Archivo                                     | Cambio                                                                                                                                                                               |
| :------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `features/auth/services/restaurarSesion.ts` | `ApiError` con `status 401` → `logInfo('auth:restauracion:anonimo')` (normal); cualquier otro (404/≥500/red) → `logError('auth:restauracion:error', {status, detalle, request_id})`. |
| `shared/utils/logger.ts`                    | Añadir `logWarn` para la categoría intermedia.                                                                                                                                       |
| `core/http/client.ts`                       | Incluir `baseURL` efectivo en `http:error` (depura configuraciones de proxy en producción).                                                                                          |

### 5.2 Tests RED nuevos (`tests/unit/restaurarSesion.test.ts`)

| Escenario                       | Mock `/api/auth/me`              | Esperado                                                    |
| :------------------------------ | :------------------------------- | :---------------------------------------------------------- |
| 401 (`ApiError` status 401)     | rechazo 401                      | anónima + `auth:restauracion:anonimo` (sin `console.error`) |
| 404 (`ApiError` status 404)     | rechazo 404                      | anónima + `auth:restauracion:error {status:404}`            |
| ≥500 (`ApiError` status 500)    | rechazo 500                      | anónima + `auth:restauracion:error` (mensaje genérico)      |
| Error de red (`Error` genérico) | rechazo `Error('Network Error')` | anónima + `auth:restauracion:error {detalle}`               |
| 200                             | `{usuario, rol}`                 | restaura sesión (existente)                                 |

### 5.3 Ajustes de `spec.md` (gate SDD)

- **§FR-04:** restauración observabilidad-diferenciada — `401` → anónimo normal; resto → `auth:restauracion:error` con `{status, detalle, request_id}`.
- **§5.5 (caso 10):** ampliar la matriz de `services/restaurarSesion` con los escenarios de la tabla 5.2.

## 6. Fase C — CSP (opcional, baja prioridad)

- En `SecurityHeadersMiddleware` del backend: añadir `report-uri`/`report-to` o eliminar `Report-Only`. No bloquea nada; puede diferirse.

## 7. Estado y decisiones pendientes

| Fase                        | Estado     | Responsable                      |
| :-------------------------- | :--------- | :------------------------------- |
| A — Despliegue backend      | pendiente  | CEO / devops                     |
| B — Observabilidad frontend | completada | `agente-plan` → `agente-builder` |
| C — CSP                     | diferido   | backend                          |
