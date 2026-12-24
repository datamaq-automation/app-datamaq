# Spec 2 — Acceso como invitado (sin credenciales)

**Estado:** terminada · retirada: el acceso de invitado ya no existe (`decisions/2026-10-15_eliminar-usuario-invitado.md`, repo padre).

> **Estado al escribirla:** Implementado (histórico) — spec original; el contrato vigente vive en docs/contratos-api.md.
> **Dependencia backend:** D-04 `POST /api/v1/auth/guest` (contrato pendiente de implementación en backend). El frontend consume el contrato; los tests usan mocks. Previo a exponer en producción, debe implementarse D-04b (scoping por rol `invitado`).

## 1. Objetivo y Contexto

Permitir entrar al dashboard público con un solo clic ("Entrar como invitado"), como lead magnet del plan Gratuito. La SPA no conoce credenciales del usuario `invitado` (regla de cero secretos): delega la emisión del token al backend.

Límites:

- No hay formulario de registro público; el invitado no crea cuenta.
- El invitado ve solo el dashboard público. El scoping de datos privados (dispositivos/telemetría/alertas) lo garantiza el backend (D-04b); la SPA no esconde vistas: consume lo que el backend devuelva para el rol.

## 2. Dominio y Puertos

### Contrato backend (D-04)

```
POST /api/v1/auth/guest    (sin body, sin autenticación previa)
```

- `200` → `LoginResponseDTO` (`{token, expira_en}`) + cookie HttpOnly `datamaq_token` con claim `rol=invitado`.
- `429` → rate limiting (anti-abuso), `detail` + `Retry-After` si D-02 está implementado.

### Servicio nuevo en `src/core/services/auth.ts`

- `entrarComoInvitado(): Promise<LoginResponse>` → `POST /api/v1/auth/guest`, valida con `LoginResponseSchema`.

## 3. Casos de Uso

### Store (`src/features/auth/stores/authStore.ts`)

Nueva acción `iniciarSesionInvitado(respuesta: LoginResponse): void`:

```ts
this.sesion = { usuario: 'invitado', rol: 'invitado', expiraEnMs: Date.parse(respuesta.expira_en) }
```

Racional: el endpoint de invitado garantiza por contrato el rol `invitado`; no hace falta esperar a `GET /api/v1/auth/me` (D-01) para conocerlo. `usuario: 'invitado'` es un rótulo público, no un secreto.

### Composable (`src/features/auth/composables/useLogin.ts`)

Nueva función `entrarComoInvitado(): Promise<boolean>`:

- `cargando = true`, `error = null`.
- éxito → `auth.iniciarSesionInvitado(respuesta)` + `router.push('/')` + `return true`.
- fallo → `error.value = mensajeDeError(e)` + `return false`.
- `finally` → `cargando = false`.

Reutiliza `mensajeDeError` (mismo mapeo: `429` con `Retry-After` si existe).

### Componente (`src/features/auth/components/LoginForm.vue`)

- Botón secundario "Entrar como invitado" debajo del botón de envío, tipo `button` (no `submit`), deshabilitado si `cargando`.
- Al pulsarlo → `entrarComoInvitado()`.

## 4. Ruta

Sin cambios: `/` (`dashboard`) ya exige `requiresAuth: true` para cualquier rol autenticado. El invitado entra al dashboard público.

## 5. Matriz de Pruebas (RED Suite)

### `tests/unit/authService.test.ts` (ampliar)

- `entrarComoInvitado` → `POST /api/v1/auth/guest` y valida `LoginResponseSchema`.
- `entrarComoInvitado` propaga `ApiError 429`.

### `tests/unit/authStore.test.ts` (ampliar)

- `iniciarSesionInvitado` guarda `usuario: 'invitado'`, `rol: 'invitado'` y `expiraEnMs` parseada; `estaAutenticado === true`.

### `tests/unit/useLogin.test.ts` (ampliar)

- `entrarComoInvitado` con éxito → llama al servicio, fija sesión invitado y navega a `/`.
- `entrarComoInvitado` ante fallo (429) → `error` con mensaje y no navega.

### `tests/component/LoginForm.spec.ts` (ampliar)

- Renderiza botón "Entrar como invitado".
- Al pulsarlo llama a `entrarComoInvitado`.

## 6. Criterios del Gauntlet

- `./scripts/pre-push.sh` termina con exit code 0.
- ESLint, `vue-tsc --noEmit`, Prettier sin errores; `test_architecture.mjs` superado.
- Cobertura global `>= 85%`.
