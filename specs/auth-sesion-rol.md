# SPEC — Sesión con rol (`/api/v1/auth/me`) y restauración desacoplada

> **Documento:** `specs/auth-sesion-rol.md`
> **Versión:** `1.0.0`
> **Estado:** `aprobado`
> **Fecha:** `2026-08-17`
> **Autor:** DataMaq — Agustín Bustos (CEO)
> **Referencia:** `spec.md` §4.2, §5.5; ítem D-01 en `docs/delegaciones-backend.md` (los documentos dedicados `docs/contrato-auth.md` y `docs/delegacion-backend-auth.md` nunca se crearon por separado)

---

## 1. Objetivo y Contexto

El JWT emitido por `datamaq-telemetry` ya incluye el claim `rol` (`admin` | `operador` | `invitado`),
pero la SPA hoy lo descarta: `SesionUsuario` solo modela `{usuario, expiraEnMs}`. Además, la
restauración de sesión sondea `GET /api/planes` como _probe_ (acoplamiento semántico) y recupera el
nombre de usuario desde `sessionStorage`, lo que puede desincronizarse.

**Objetivo:** modelar el `rol` en la sesión de la SPA, restaurar la sesión mediante el endpoint
dedicado `GET /api/v1/auth/me` (D-01) y eliminar el probe de `/api/planes` y la persistencia en
`sessionStorage`.

**Fuera de alcance:** lógica de negocio por rol (Spec 2 invitado, Spec 5 alta administrada),
pantalla de perfil (Spec 4), UI condicional por rol.

**Dependencia backend:** `D-01 — GET /api/v1/auth/me → 200 {usuario, rol} / 401`. Hasta que el backend
lo implemente, el contrato queda tipado y testeado en cliente (unit con mocks); en integración real
la restauración degrada a sesión anónima (no rompe el login).

---

## 2. Dominio & Contratos (core)

### 2.1. Tipos (`core/types/auth.ts`)

```ts
export type RolUsuario = 'admin' | 'operador' | 'invitado'

export interface SesionUsuario {
  usuario: string
  rol: RolUsuario | null // null = rol desconocido (login recién emitido, sin /me aún)
  expiraEnMs: number | null
}

export interface MeResponse {
  usuario: string
  rol: RolUsuario
}
```

`sesionExpirada(sesion, ahoraMs)` permanece idéntico (solo considera `expiraEnMs`).

### 2.2. Schemas (`core/schemas/auth.ts`)

```ts
export const RolUsuarioSchema = z.enum(['admin', 'operador', 'invitado'])
export const MeResponseSchema = z.object({
  usuario: z.string().min(1),
  rol: RolUsuarioSchema,
})
```

`LoginRequestSchema` y `LoginResponseSchema` no cambian (el login no devuelve rol; el rol llega vía `/me`).

### 2.3. Servicio (`core/services/auth.ts`)

```ts
export async function obtenerUsuarioActual(): Promise<MeResponse>
```

- `GET /api/v1/auth/me`, valida con `MeResponseSchema`, propaga `ApiError` (401/≥500) y rechaza rol inválido.

---

## 3. Estado & Restauración

### 3.1. `features/auth/stores/authStore.ts`

- `iniciarSesion(usuario, respuesta)`: guarda `{usuario, rol: null, expiraEnMs: Date.parse(expira_en)}`. **Elimina** la escritura en `sessionStorage`.
- `restaurarSesion(me: MeResponse)`: guarda `{usuario, rol, expiraEnMs: null}`.
- `cerrarSesion()`: limpia memoria. **Elimina** la limpieza de `sessionStorage`.
- Nuevo getter `rol: RolUsuario | null`.

### 3.2. `features/auth/services/restaurarSesion.ts`

```ts
export async function restaurarSesion(pinia: Pinia): Promise<void>
```

- Llama `obtenerUsuarioActual()`; en éxito `useAuthStore(pinia).restaurarSesion(me)`; ante `ApiError` (401) la sesión queda anónima. **Ya no** consulta `/api/planes` ni `sessionStorage`.

### 3.3. `app/router/index.ts` — guardia con rol

- La guardia sigue basada en `estaAutenticado`.
- Añade soporte opcional `meta.requiereRol?: RolUsuario[]`: si la ruta exige rol y `auth.rol` no está en la lista → redirigir a `dashboard`. Si `auth.rol` es `null` y se exige rol → redirigir a `dashboard` (rol insuficiente conocido).

### 3.4. `shared/config/constants.ts`

- Eliminar `USUARIO_STORAGE_KEY` (sin usos restantes).

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Tipo | Archivo                              | Escenario (Gherkin)                                                                                                                                                                       |
| :-- | :--- | :----------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | unit | `tests/unit/schemas.test.ts`         | `RolUsuarioSchema` acepta `admin`/`operador`/`invitado` y rechaza valores inválidos; `MeResponseSchema` acepta `{usuario, rol}` y rechaza `rol` faltante/inválido.                        |
| T2  | unit | `tests/unit/authService.test.ts`     | `obtenerUsuarioActual()` hace `GET /api/v1/auth/me`, valida `{usuario, rol}` y propaga `ApiError 401`; rechaza `rol` inválido.                                                               |
| T3  | unit | `tests/unit/restaurarSesion.test.ts` | Con `/me` exitoso restaura `{usuario, rol}` (autenticado); con `401` queda anónima; no llama a `/api/planes`.                                                                             |
| T4  | unit | `tests/unit/authStore.test.ts`       | `iniciarSesion` guarda `rol: null` y **no** toca `sessionStorage`; `restaurarSesion(me)` guarda `{usuario, rol}`; `cerrarSesion` limpia sin `sessionStorage`; getter `rol` expone el rol. |
| T5  | unit | `tests/unit/router.test.ts`          | Ruta con `meta.requiereRol: ['admin']` redirige a `dashboard` para `operador`/rol `null` y permite para `admin`.                                                                          |

---

## 5. Criterios del Gauntlet

```bash
npm run lint            # 0 errores, 0 warnings
npm run type-check      # vue-tsc --noEmit, 0 diagnósticos
npm run format:check    # prettier --check ., 0 diferencias
node test_architecture.mjs   # exit code 0
npm run test:unit -- --coverage   # 100% tests aprobados, cobertura ≥85%
```

Sin relajar tests. Prohibido `any`, `@ts-ignore`, `@ts-nocheck`.
