# Contrato de Integración — Autenticación (`datamaq-telemetry`)

> **Estado:** implementado y verificado en backend (dev).
> **Origen:** contrato consumido por `app-datamaq` Fase 2 (autenticación real) contra `datamaq-telemetry`.
> **Referencia de implementación:** `datamaq-telemetry/docs/integracion-auth-frontend.md`.
> **Delegación de tareas pendientes del backend:** `docs/delegacion-backend-auth.md`.

## Endpoint propuesto

```
POST /api/auth/login
Content-Type: application/json
```

### Request — `LoginRequestDTO`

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

### Response `200` — `LoginResponseDTO`

| Campo       | Tipo                | Descripción                                                         |
| :---------- | :------------------ | :------------------------------------------------------------------ |
| `token`     | `string`            | Token de sesión (JWT u opaco) para `Authorization: Bearer <token>`. |
| `expira_en` | `string` (ISO 8601) | Fecha/hora de expiración del token.                                 |

```json
{
  "token": "<token_de_sesion>",
  "expira_en": "2026-08-17T18:00:00Z"
}
```

### Errores

| Código | `detail`                                     | Significado                                           |
| :----- | :------------------------------------------- | :---------------------------------------------------- |
| `401`  | `credenciales_invalidas`                     | Usuario o contraseña incorrectos.                     |
| `403`  | `usuario_inactivo`                           | Cuenta deshabilitada.                                 |
| `422`  | `detail` = array `[{type, loc, msg, input}]` | Validación de DTO fallida (formato estándar FastAPI). |

## Expectativas de la SPA

1. Persistir el token en `localStorage` (o store Pinia) y adjuntarlo como `Authorization: Bearer <token>`.
2. Ante `401`, redirigir a `/login` y limpiar sesión.
3. El token NO es un secreto de cliente (es emitido por backend); la SPA nunca genera ni firma tokens reales.

## Impacto en `app-datamaq` al habilitarse

Cambios ya aplicados en capa `core`/`features` (Fase 2):

- `core/types/auth.ts`, `core/schemas/auth.ts` (tipados como contrato; `expira_en` validado como fecha parseable).
- `features/auth/stores/authStore.ts` (persiste `{token, usuario, expiraEnMs}` y valida vigencia).
- `core/services/auth.ts` (servicio HTTP `login()`; reemplaza la simulación demo).
- `core/http/client.ts` (interceptor `Authorization: Bearer` + manejo global 401 + normalización de `detail`).
- Sin impacto en `app/` (vistas) ni `shared/ui/`.
