# Spec: Ocultar Facturación/Suscripción para organizaciones cooperativas

**Estado:** terminada

> **Estado al escribirla:** aprobada · **Fecha:** 2026-09-27 · **Dueño:** repo padre (orquestación)
> **Decisiones aplicables:** `../../decisions/2026-09-27_datamaq-modelo-tecnico-cooperativas.md` (repo padre),
> `../../decisions/2026-09-27_es-cooperativa-via-me-no-env-var.md` (repo padre)
> **Repos afectados:** `datamaq-telemetry` (expone `es_cooperativa` en `/me`, bloque paralelo,
> no se toca desde acá), `app-datamaq` (este bloque)

## 1. Objetivo y Contexto

**Objetivo:** que una organización marcada `es_cooperativa=true` en el backend no vea ni pueda
navegar a la UI de suscripción/facturación (que no le aplica: retención ilimitada, sin cupo, sin
cobro — ya implementado en `datamaq-telemetry`, commit `2436f34`).

**Alcance:** condicionar por dato de sesión (`auth.esCooperativa`, poblado desde `/me`), no por
variable de entorno de build. El deployment es multi-tenant: `data/organizaciones.yml` tiene 4
organizaciones en un solo `app-datamaq`, 2 con `es_cooperativa: true` y 2 sin el flag — un flag de
build aplicaría el mismo comportamiento a todas.

**Fuera de alcance:** cualquier cambio en `datamaq-telemetry` (bloque paralelo de otra sesión);
cualquier cambio de copy/marketing (`www-datamaq`, Fase 4, sesión posterior).

**Certezas verificadas en este repo:**

- `src/core/types/auth.ts` — `MeResponse` (respuesta cruda de `/me`) y `SesionUsuario`
  (estado normalizado del store) ya seguían el patrón exacto a replicar: comentario
  `/** Estado comercial (Fase 5 del plan de billing) — ausente si el backend todavía no lo manda. */`
  sobre `planNombre`/`modoFree`/`retentionDays`/`notificacionesHabilitadas`.
- `src/core/schemas/auth.ts` — `MeResponseSchema` (Zod) valida `/me`; campos opcionales del
  backend (`modo_free`, `retention_days`, etc.) usan `.optional()` sin `.default()` en el schema
  — el default real se aplica en el store (`?? true`, `?? 7`), no en el schema.
- `src/features/auth/stores/authStore.ts` — `restaurarSesion(me: MeResponse, …)` mapea
  `MeResponse` → `SesionUsuario`. Es el único punto de mapeo; no hay otro lugar que lea `/me`.
- `src/features/auth/stores/authStore.ts` — getter `esAdmin` es el patrón exacto de getter
  booleano derivado de `sesion.rol` a replicar para `esCooperativa` (pero derivado de un campo
  propio de `SesionUsuario`, no de `rol`).
- `src/App.vue` — `const auth = useAuthStore()` ya importado; línea con
  `<RouterLink v-if="auth.esAdmin" to="/suscripcion">Facturación</RouterLink>` dentro del panel
  `menu-cuenta-panel` (`role="menu"`).
- `src/app/router/index.ts` — ruta `/suscripcion` → `SuscripcionPage.vue`, hoy gateada
  solo por `meta: { requiresAuth: true, requiereRol: ['superadmin', 'admin'] }`.
- `src/app/router/index.ts`, `router.beforeEach` — ya rechaza por rol vía
  `tieneRolRequerido(to.meta.requiereRol, auth.rol)`, con `return { name: 'dashboard' }`
  como redirect (nunca 404). Patrón exacto replicado para el rechazo por cooperativa.

**Ya hecho por el padre:** decisión registrada, spec base y esta corrección, `TODO.md`
actualizado. Nada de código.

---

## 2. Dominio & Puertos

### Tipo: `MeResponse` (`src/core/types/auth.ts`)

```ts
export interface MeResponse {
  // ...existentes sin cambios...
  /** Cooperativa (sin fines de lucro): sin suscripción, retención ilimitada. Backend §es_cooperativa. */
  es_cooperativa?: boolean
}
```

### Tipo: `SesionUsuario` (`src/core/types/auth.ts`)

```ts
export interface SesionUsuario {
  // ...existentes sin cambios...
  esCooperativa?: boolean
}
```

### Schema: `MeResponseSchema` (`src/core/schemas/auth.ts`)

Campo opcional, mismo estilo que `modo_free`:

```ts
es_cooperativa: z.boolean().optional(),
```

Sin `.default()` en el schema (igual que el resto de los opcionales) — el default vive en el
store, como ya hace `modoFree: (state) => state.sesion?.modoFree ?? true`.

### Store: `useAuthStore` (`src/features/auth/stores/authStore.ts`)

- Getter nuevo, mismo bloque que `esAdmin`/`esSuperAdmin`:
  ```ts
  esCooperativa: (state): boolean => state.sesion?.esCooperativa ?? false,
  ```
  Default `false` (no `true`): ante ausencia del campo (backend viejo, aún sin desplegar el
  bloque paralelo), el comportamiento debe ser el actual — mostrar Facturación —, no ocultarla
  para todos por accidente.
- `restaurarSesion`: agregar `esCooperativa: me.es_cooperativa ?? false,` al objeto
  `this.sesion`.

---

## 3. Casos de Uso & DTOs

No hay nuevos casos de uso ni llamadas HTTP — el dato viaja en la respuesta de `/me` que ya se
consume en `restaurarSesion`. Dos puntos de consumo del getter `auth.esCooperativa`:

1. **`src/App.vue`** — condición del `RouterLink` a `/suscripcion`:

   ```vue
   <RouterLink v-if="auth.esAdmin && !auth.esCooperativa" to="/suscripcion" ...>
   ```

   (mantiene el chequeo de rol existente; agrega el de cooperativa)

2. **`src/app/router/index.ts`, guard `beforeEach`** — rechazo de navegación directa:
   ```ts
   if (to.name === 'suscripcion' && auth.esCooperativa) return { name: 'dashboard' }
   ```
   Agregado como línea propia junto al chequeo de rol existente, mismo redirect
   (`{ name: 'dashboard' }`), para no introducir un segundo tipo de rechazo (404) donde el patrón
   existente usa redirect.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Caso                                                                        | Input                                         | Esperado                                                                 |
| --- | --------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------ |
| T1  | `/me` sin `es_cooperativa` (backend viejo)                                  | `MeResponse` sin el campo                     | `auth.esCooperativa === false`, comportamiento actual sin cambios        |
| T2  | `/me` con `es_cooperativa: false`                                           | admin de organización no-cooperativa          | Link "Facturación" visible; `/suscripcion` navegable                     |
| T3  | `/me` con `es_cooperativa: true`                                            | admin de organización cooperativa             | Link "Facturación" **no** renderizado en el DOM (`v-if`, no `v-show`)    |
| T4  | Navegación directa a `/suscripcion` con `es_cooperativa: true`              | `router.push({ name: 'suscripcion' })`        | Redirige a `{ name: 'dashboard' }`, nunca monta `SuscripcionPage.vue`    |
| T5  | Navegación directa a `/suscripcion` con `es_cooperativa: false` y rol admin | `router.push({ name: 'suscripcion' })`        | Navega normalmente (sin regresión del chequeo de rol existente)          |
| T6  | Schema Zod                                                                  | payload con `es_cooperativa: "true"` (string) | `MeResponseSchema.safeParse` falla (tipo estricto boolean, sin coerción) |

Implementado en: `tests/unit/authStore.test.ts` (T1-T3 store), `tests/unit/router.test.ts`
(T4-T5), `tests/unit/schemas.test.ts` (T6).

---

## 5. Criterios del Gauntlet

- `npm run gauntlet` verde: `test_architecture.mjs`, `vue-tsc`, ESLint, Prettier, Vitest (cobertura ≥85% no debe bajar por este cambio).
- Sin nuevas dependencias entre `features/` (el cambio vive en `core/`, `app/router`, `App.vue` — ninguno es un `features/*` importando otro).
- Commit atómico en español, con el "por qué" (multi-tenant, no build flag) en el cuerpo.
- No pushear sin autorización explícita del dueño (regla del repo padre, `AGENTS.md` raíz §1).

**Estado de ejecución:** implementado y verificado 2026-09-27. `npm run gauntlet` completo en
verde (lint, prettier, tests, type-check, build).
