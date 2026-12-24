# Spec: Selector de plantas en Header para Superadministrador

**Estado:** terminada

> **Estado al escribirla:** en curso · **Fecha:** 2026-09-25 · **Dueño:** sesión hija en app-datamaq
> **Decisiones aplicables:** `decisions/2026-09-25_selector-plantas-header-superadmin.md` (repo padre)
> **Repos afectados:** `app-datamaq`

## 1. Objetivo y Contexto

**Objetivo:** Agregar un selector de plantas en el Header/Top Nav (`App.vue`) para que el Superadministrador pueda navegar entre plantas accesibles sin editar URL ni navegar a otra vista.

**Alcance:**

- Nuevo componente `SelectorPlanta.vue` en `src/features/telemetria/components/`.
- Integración en `src/App.vue` para mostrar en Header cuando `esSuperAdmin && plantas.length > 1`.
- Navegación directa vía `router.push({ name: 'planta', params: { plantaId } })`.

**Fuera de alcance:**

- Cambios en logger/cliente.ts por duplicación de alertas (hipótesis backend).
- Refactoring de `useSeleccionTelemetria` más allá de lo necesario.

**Certezas verificadas en este repo (rutas, callers, qué borrar):**

- Router: ruta `planta`, param `plantaId` (`src/app/router/index.ts:53-54`).
- Auth: `auth.esSuperAdmin` desde `authStore.ts:24`.
- UI: badge en `App.vue:218-232`, patrón `v-if` en `App.vue:467`.
- Datos: `useDispositivosStore().plantas` ya cargadas (no fetch).

**Ya hecho por el padre:**

- Investigación de routing, auth, composables.
- Decisión registrada.

## 2. Dominio & Puertos

### Tipos de Datos

- **Planta (Entidad):** `{ id: string; nombre: string }` (ya existente en `Dispositivo.ts`).
- **Selector Props:** `{ plantas: Planta[]; plantaActivaId: string | null; esSuperAdmin: boolean }`.
- **Evento:** `@seleccionar="(plantaId: string) => void"`.

### Puertos / Interfaces

1. **Entrada (Props):**
   - `plantas: Array<{ id: string; nombre: string }>`
   - `plantaActivaId: string | null`
   - `esSuperAdmin: boolean`

2. **Salida (Emit):**
   - `seleccionar(plantaId: string)` — cuando el usuario selecciona una planta.

3. **Comportamiento:**
   - Componente renderiza un `<select>` con las plantas.
   - Solo visible si `esSuperAdmin && plantas.length > 1`.
   - Al cambiar selección, emite evento con el ID.
   - Padre (`App.vue`) maneja la navegación vía `router.push()`.

## 3. Casos de Uso & DTOs

### CU-1: Mostrar Selector (Superadmin, múltiples plantas)

**Precondición:** Usuario es Superadmin y hay ≥2 plantas.

**Flujo:**

1. `App.vue` renderiza `<SelectorPlanta>` en Header.
2. Componente recibe `plantas`, `plantaActivaId`, `esSuperAdmin = true`.
3. Renderiza `<select>` con opciones listadas.
4. Planta activa está pre-seleccionada.

**Resultado:** Selector visible, accesible.

### CU-2: Cambiar Planta

**Precondición:** Selector visible.

**Flujo:**

1. Usuario hace click en selector.
2. Selecciona planta distinta de la actual.
3. Componente emite `seleccionar(plantaId)`.
4. `App.vue` llama `router.push({ name: 'planta', params: { plantaId } })`.
5. Route cambia a `/plantas/{plantaId}`.
6. `computed plantaActiva` en `App.vue` se actualiza.
7. Datos de telemetría se recargan (vía `DashboardView` y `useTelemetryDashboard`).

**Resultado:** URL cambia, datos recargados, selector ahora muestra la nueva planta activa.

### CU-3: Ocultar Selector

**Precondición:** Usuario no es Superadmin O solo hay 1 planta.

**Flujo:**

1. `App.vue` evalúa condición `v-if="auth.esSuperAdmin && plantas.length > 1"`.
2. Si falso, no renderiza `<SelectorPlanta>`.

**Resultado:** Selector no visible. Badge "Planta activa" sigue mostrándose en sidebar.

## 4. Matriz de Pruebas (RED Suite)

### Unitarias (src/features/telemetria/components/SelectorPlanta.spec.ts)

| Caso                       | Entrada                                                | Esperado                                         | Notas                   |
| -------------------------- | ------------------------------------------------------ | ------------------------------------------------ | ----------------------- |
| U-1: Renderiza opciones    | `plantas=[{id:'1', nombre:'A'}, {id:'2', nombre:'B'}]` | `<select>` con 2 options                         | Props válidas           |
| U-2: Pre-selecciona activa | `plantaActivaId='1'`                                   | Option '1' tiene `value='1'`                     | Refleja estado actual   |
| U-3: Emite seleccionar     | Usuario hace `@change` a option '2'                    | `emit('seleccionar', '2')`                       | Evento correcto         |
| U-4: Sin plantas           | `plantas=[]`                                           | `<select>` vacío o deshabilitado                 | Edge case               |
| U-5: 1 sola planta         | `plantas=[{id:'1', ...}]`                              | Render OK (condición de visibilidad es en padre) | Accesible en componente |

### e2e / Integración (tests/e2e/selector-planta.cy.ts)

| Caso                            | Setup                                               | Acción                                   | Esperado                                             |
| ------------------------------- | --------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| E-1: Visible solo Superadmin    | Login como Superadmin, 2+ plantas                   | Revisar Header                           | Selector visible                                     |
| E-2: Oculto para Operador       | Login como Operador                                 | Revisar Header                           | Sin selector                                         |
| E-3: Oculto 1 sola planta       | Login Superadmin, 1 planta                          | Revisar Header                           | Sin selector (plantaActiva sigue visible en sidebar) |
| E-4: Cambiar planta             | Selector visible, click en otra                     | URL → `/plantas/{nuevo_id}`              | Datos recargados, selector refleja cambio            |
| E-5: Navegación preserva estado | En `/plantas/1/dispositivos/10`, cambiar a planta 2 | URL → `/plantas/2`, fallback a dashboard | No queda en dispositivo de otra planta               |

### Smoke (Gauntlet)

- `npm run gauntlet` incluye lint, type-check, test, build. Debe pasar sin errores.
- Test de arquitectura (`scripts/test_architecture.mjs`): componente en `features/telemetria/components/` ✓.
- Prettier en archivos nuevos.

## 5. Criterios del Gauntlet

Antes de commitear:

- [ ] `npm run lint` — sin errores/warnings.
- [ ] `npm run type-check` — 0 errores TS.
- [ ] `npm run test` — tests unitarios del selector pasan (U-1 a U-5).
- [ ] `npm run build` — build sin errores.
- [ ] Revisión manual en dev:
  - [ ] Superadmin + 2+ plantas: selector visible en Header.
  - [ ] Operador: selector oculto.
  - [ ] 1 planta Superadmin: selector oculto.
  - [ ] Click selector → URL cambia → datos recargados.
  - [ ] Selector refleja cambio de planta actual.
- [ ] `git status` — solo archivos esperados modificados.

## Verificación cruzada final

- [x] Sesión hija completó Secciones 2–5.
- [ ] Componente implementado + integrado en `App.vue`.
- [ ] Navegación funciona: click → URL cambia → datos recargados.
- [ ] Tests gauntlet pasan.
- [ ] Commit creado.
