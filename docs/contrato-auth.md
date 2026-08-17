# Contrato de Integración — Autenticación (`datamaq-telemetry`)

> **Estado:** implementado y verificado en backend (dev), con autenticación por cookie HttpOnly.
> **Origen:** contrato consumido por `app-datamaq` (autenticación real) contra `datamaq-telemetry`.
> **Referencia de implementación:** `datamaq-telemetry/docs/integracion-auth-frontend.md`.
> **Delegación de tareas pendientes del backend:** `docs/delegacion-backend-auth.md`.

## Endpoints

```
POST /api/auth/login    Content-Type: application/json
POST /api/auth/logout
```

### Login — Request `LoginRequestDTO`

| Campo        | Tipo     | Requerido | Descripción                                               |
| :----------- | :------- | :-------- | :-------------------------------------------------------- |
| `usuario`    | `string` | sí        | Identificador del usuario (email o username).             |
| `contrasena` | `string` | sí        | Contraseña en texto plano (transporte SIEMPRE por HTTPS). |

```json
{
  "usuario": "operador@planta.local",
  "contrasena": "********"
}
```

### Login — Response `200` `LoginResponseDTO`

| Campo       | Tipo                | Descripción                         |
| :---------- | :------------------ | :---------------------------------- |
| `token`     | `string`            | Token de sesión (JWT HS256).        |
| `expira_en` | `string` (ISO 8601) | Fecha/hora de expiración del token. |

Además, el backend emite `Set-Cookie: datamaq_token=<token>; HttpOnly; SameSite=strict; Max-Age=28800` (y `Secure` en producción). **La SPA no lee ni almacena el token:** la cookie viaja automáticamente en cada request same-origin.

```json
{
  "token": "<token_de_sesion>",
  "expira_en": "2026-08-17T18:00:00Z"
}
```

### Logout — `POST /api/auth/logout`

Borra la cookie `datamaq_token` en el backend. La SPA no valida el cuerpo de respuesta: el cierre local es incondicional (aun si el backend falla o la cookie ya venció).

### Errores

| Código | `detail`                                     | Significado                                                     |
| :----- | :------------------------------------------- | :-------------------------------------------------------------- |
| `401`  | `credenciales_invalidas`                     | Usuario o contraseña incorrectos.                               |
| `403`  | `usuario_inactivo`                           | Cuenta deshabilitada.                                           |
| `422`  | `detail` = array `[{type, loc, msg, input}]` | Validación de DTO fallida (formato estándar FastAPI).           |
| `429`  | `Demasiados intentos, reintentá más tarde`   | Rate limiting de login.                                         |
| `≥500` | JSON genérico                                | Error interno; correlacionar con `request_id` (pendiente D-03). |

## Expectativas de la SPA

1. La cookie `datamaq_token` viaja sola (same-origin, proxy dev/reverse proxy prod). No se envía `Authorization: Bearer` manualmente.
2. Ante `401`, redirigir a `/login` y limpiar sesión en memoria.
3. El token NO es un secreto de cliente (es emitido por backend); la SPA nunca genera ni firma tokens reales.
4. Al recargar, restaurar la sesión sondeando un endpoint protegido (la cookie no es legible por JS).
5. Ante `429`, mostrar el mensaje del backend y, si existe `Retry-After`, los segundos de espera.

## Impacto en `app-datamaq` (Fase 3 — cookie HttpOnly)

Cambios ya aplicados en capa `core`/`features`:

- `core/types/auth.ts`: `SesionUsuario = {usuario, expiraEnMs: number | null}` (sin token).
- `core/schemas/auth.ts`: `LoginResponseSchema` intacto (el body sigue devolviendo `token`, que el store ignora).
- `core/http/client.ts`: sin interceptor Bearer; `ApiError` con `retryAfterSegundos` y `requestId`; mensaje genérico para `≥500`.
- `core/services/auth.ts`: `login()` + `logout()` (`POST /api/auth/logout`).
- `features/auth/stores/authStore.ts`: sesión en memoria + `restaurarSesion()`.
- `features/auth/composables/useLogin.ts`: manejo de 429 y cierre vía `logout()`.
- `features/auth/services/restaurarSesion.ts`: session probe (`GET /api/planes`) al arrancar.
- `main.ts`: arranque asíncrono con restauración de sesión previa al mount.
- `shared/config/constants.ts`: `API_URL` relativo (`''`), `WS_URL` same-origin (`/ws/live`).

## Tareas delegadas al backend (pendientes)

- **D-01:** `GET /api/auth/me` → `{usuario, rol}` para restaurar la sesión con el usuario real tras recargar.
- **D-02:** header `Retry-After` en respuestas `429`.
- **D-03:** `request_id`/`trace_id` en errores `≥500` (header `X-Request-ID` o campo en el body).
