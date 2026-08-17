# Contrato de Integración — Autenticación (`datamaq-telemetry`)

> **Estado:** propuesta pendiente de implementación en backend.
> **Origen:** `app-datamaq` Fase 1 implementa login demo local porque `datamaq-telemetry` no expone endpoint de autenticación (verificado en su código fuente).
> **Objetivo:** alinear al equipo backend sobre el contrato a implementar para habilitar la autenticación real.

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

| Código | `detail`                 | Significado                          |
| :----- | :----------------------- | :----------------------------------- |
| `401`  | `credenciales_invalidas` | Usuario o contraseña incorrectos.    |
| `403`  | `usuario_inactivo`       | Cuenta deshabilitada.                |
| `422`  | `cuerpo_invalido`        | Validación de DTO fallida (FastAPI). |

## Expectativas de la SPA

1. Persistir el token en `localStorage` (o store Pinia) y adjuntarlo como `Authorization: Bearer <token>`.
2. Ante `401`, redirigir a `/login` y limpiar sesión.
3. El token NO es un secreto de cliente (es emitido por backend); la SPA nunca genera ni firma tokens reales.

## Impacto en `app-datamaq` al habilitarse

Cambios contenidos en capa `core`/`features`:

- `core/types/auth.ts`, `core/schemas/auth.ts` (ya tipados como contrato).
- `features/auth/stores/authStore.ts` (reemplazar simulación por llamada real).
- `core/services/auth.ts` (nuevo servicio HTTP).
- Sin impacto en `app/` ni `shared/`.
