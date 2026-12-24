# SPEC — Tarjeta "Qué estás viendo" y Normalización de Query Params (`?dispositivo=` / `?nodo=`)

**Estado:** terminada · reemplazada por `specs/ui-por-rol.md`.

> **Documento:** `specs/done/tarjeta-que-estas-viendo-y-routing.md`
> **Versión:** `1.0.0`
> **Estado al escribirla:** `aprobado`
> **Fecha:** `2026-09-19`
> **Autor:** DataMaq — Equipo de Frontend & Arquitectura
> **Referencia:** auditoría de la tarjeta de ubicación (documento no conservado) (H-1, H-10), el plan de la tarjeta (no conservado), `AGENTS.md` §Gate de bloqueo, WCAG 2.1 AA
> **Componentes:**
>
> - `src/features/telemetria/composables/useSeleccionTelemetria.ts`
> - `src/features/telemetria/components/SelectorJerarquicoDispositivo.vue`
> - `src/features/telemetria/components/NodoArbolItem.vue`
> - `src/app/views/CargasPage.vue`
> - `src/features/telemetria/views/DashboardView.vue`

---

## 1. Objetivo y Contexto

1. **Resolución de Query Params (`?dispositivo=` vs `?nodo=` vs `?dispositivos=`):**
   - El contrato de API del backend (`openapi.json`) utiliza `device_id` / `dispositivo_id` para dispositivos individuales y `nodo_id` para agregaciones de nodos unifilares. No existe parámetro plural `dispositivos`.
   - En el frontend, el composable `useSeleccionTelemetria` utiliza `?dispositivo=` y `?nodo=`. Si un usuario o enlace externo introduce `?dispositivos=` (plural), el sistema debe normalizarlo automáticamente a `?dispositivo=`.
   - La página de `/cargas` debe sincronizar su selección con `?dispositivo=` en la URL vía `useSeleccionTelemetria`, permitiendo links compartibles.
   - En `/cargas`, se remueve el `<details>` redundante con `DeviceSelector` plano (resolviendo H-10 de la auditoría).

2. **Mejora UX en la tarjeta "Qué estás viendo":**
   - **H-1 (Identidad y visibilidad del estado):** La tarjeta titula "Qué estás viendo" pero no informa qué elemento está seleccionado a primera vista si el árbol está colapsado. Se incorpora un indicador contextual con la entidad activa (`Dispositivo: <Nombre>` o `Nodo: <Nombre> [Total agregado]`).
   - **Interacción y affordance en nodos:** En `NodoArbolItem.vue`, cuando `permiteNodoAgregado` está activo, hacer clic en el nombre del nodo debe seleccionar el nodo agregado (`@seleccionar-nodo`), manteniendo el chevron independiente para expandir/colapsar.

---

## 2. Matriz de Cambios y Contratos

### 2.1 `useSeleccionTelemetria.ts`

- Soporte para `route.query.dispositivos`:
  - Si `route.query.dispositivo` no está presente pero `route.query.dispositivos` sí (como string), se toma su valor como selección de dispositivo y se normaliza la URL reemplazándolo por `?dispositivo=`.
  - La exclusión mutua se mantiene: `nodo` purga tanto `dispositivo` como `dispositivos`.

### 2.2 `CargasPage.vue`

- Integra `useSeleccionTelemetria()`.
- Lee `dispositivoSeleccionadoId` y sincroniza con `cargas` y `dispositivos.seleccionarDispositivo()`.
- Al cambiar dispositivo en el selector jerárquico, actualiza la URL.
- Elimina el `<details class="mt-3">` con `DeviceSelector` para cumplir con la fuente única de verdad.

### 2.3 `SelectorJerarquicoDispositivo.vue`

- Incorpora badge o subcabecera con el elemento actualmente seleccionado:
  - Si hay `nodoSeleccionadoId`: busca el nodo en `nodos` y muestra `Nodo: <nombre> · Total agregado`.
  - Si hay `seleccionadoId`: busca el dispositivo en `dispositivos` y muestra `Equipo: <nombre>`.
- Expone `data-test="contexto-seleccion-activa"`.

### 2.4 `NodoArbolItem.vue`

- Cuando `permiteNodoAgregado` es `true`, el nombre del nodo se convierte en un botón accesible con `type="button"` que emite `seleccionar-nodo`.
- Si `permiteNodoAgregado` es `false`, permanece como `<span>` de texto plano.

---

## 3. Matriz de Pruebas (TDD RED -> GREEN)

1. `tests/unit/useSeleccionTelemetria.test.ts`:
   - Normaliza `?dispositivos=` plural a `?dispositivo=` singular.
   - Si vienen ambos (`dispositivo` y `dispositivos`), `dispositivo` manda y `dispositivos` se limpia.
   - Si viene `nodo` y `dispositivos`, `nodo` gana y limpia ambos.
2. `tests/component/SelectorJerarquicoDispositivo.spec.ts`:
   - Renderiza el contexto de selección activa cuando hay un dispositivo seleccionado.
   - Renderiza el contexto de selección activa cuando hay un nodo seleccionado.
3. `tests/component/NodoArbolItem.spec.ts`:
   - El nombre del nodo emite `seleccionar-nodo` cuando `permiteNodoAgregado` es `true`.
4. `tests/component/CargasPage.spec.ts`:
   - Verifica que `/cargas` no renderiza el selector plano legacy y sincroniza con la URL.
