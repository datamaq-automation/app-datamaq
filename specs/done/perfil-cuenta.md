# Spec 4 — Perfil / Mi cuenta

**Estado:** terminada

> **Estado al escribirla:** Implementado (histórico) — spec original; el contrato vigente vive en docs/contratos-api.md.
> **Dependencia backend:** `GET /api/auth/me` (D-01) para conocer el `rol` en sesiones restauradas. Sin D-01 el rol es `null` y la vista muestra "—". El frontend consume el contrato; los tests usan mocks.

## 1. Objetivo y Contexto

Dar al usuario autenticado una vista "Mi cuenta" que muestre su identidad (`usuario` y `rol`) y le permita cerrar sesión. Cualquier rol autenticado (`admin`, `operador`, `invitado`) puede acceder.

Límites:

- No hay edición de perfil, ni cambio de contraseña, ni gestión de usuarios (eso es D-05, backend administrado).
- La vista es de solo lectura: consume el estado en memoria del `authStore` (nunca el token ni `localStorage`).
- El cierre de sesión reutiliza `useLogin().cerrarSesion()` (que llama `POST /api/auth/logout` y limpia la sesión).

## 2. Dominio y Puertos

Sin entidades nuevas. Se reutiliza `SesionUsuario` (`usuario`, `rol`, `expiraEnMs`) y el getter `rol` del `authStore`.

## 3. Casos de Uso

### Ruta (`src/app/router/index.ts`)

- Nueva ruta `/perfil`, `name: 'perfil'`, componente `PerfilView.vue`, `meta: { requiresAuth: true }`.
- Sin `requiereRol`: accesible para cualquier rol autenticado.

### Vista (`src/features/auth/views/PerfilView.vue`)

- Lee `auth.usuario` y `auth.rol` desde `useAuthStore()`.
- Muestra:
  - Título "Mi cuenta".
  - Tarjeta con "Usuario" → `auth.usuario ?? '—'`.
  - Tarjeta con "Rol" → `auth.rol ?? '—'`.
  - Botón "Salir" → `useLogin().cerrarSesion()`.

### Cabecera (`src/App.vue`)

- Ampliar `mostrarCabecera` para mostrarla en rutas autenticadas: `dashboard`, `dispositivos`, `perfil`.
- Añadir navegación con enlaces "Dashboard" (`/`), "Dispositivos" (`/dispositivos`) y "Mi cuenta" (`/perfil`) mediante `RouterLink`.
- Mantener el botón "Salir" existente.

## 4. Matriz de Pruebas (RED Suite)

### `tests/unit/router.test.ts` (ampliar)

- Sin sesión → `/perfil` redirige a `login`.
- Con sesión vigente (cualquier rol) → `/perfil` resuelve a `perfil`.

### `tests/component/PerfilView.spec.ts` (nuevo)

- Renderiza "Usuario" con el valor de `auth.usuario`.
- Renderiza "Rol" con el valor de `auth.rol`.
- Al pulsar "Salir" llama a `cerrarSesion` del composable.

### `tests/component/App.spec.ts` (ampliar)

- Con sesión en `dashboard` la cabecera muestra enlace "Mi cuenta".
- Con sesión en `perfil` la cabecera se muestra.

## 5. Criterios del Gauntlet

- `./scripts/pre-push.sh` termina con exit code 0.
- ESLint, `vue-tsc --noEmit`, Prettier sin errores; `test_architecture.mjs` superado.
- Cobertura global `>= 85%`.
