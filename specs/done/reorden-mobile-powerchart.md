# SPEC: Reordenamiento Responsivo de Widgets en Dashboard (`DashboardView`)

**Estado:** terminada · reemplazada por `specs/ui-por-rol.md`.

> **Documento:** `specs/done/reorden-mobile-powerchart.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/views/DashboardView.vue`
> - `tests/component/DashboardView.spec.ts`

> **Superseded (2026-09-12):** el Dashboard fue reestructurado en v1.9.0 — la grilla plana de
> `order-*`/`lg:order-*` descrita abajo ya no existe. Hoy hay 4 bloques primarios (Selector
> jerárquico, Última lectura, Potencia, Alertas) más una sección colapsable "Análisis avanzado"
> (Voltímetros, Energía, Histograma, Diagnóstico Fasorial). Ver `CHANGELOG.md` [1.9.0] y el
> `DashboardView.vue` actual para el layout vigente. Cuerpo original conservado por trazabilidad
> histórica.

---

## 1. Requisitos Funcionales y de Layout UI/UX

1. **Reordenamiento Responsivo Mobile-First:**
   - En viewports móviles (`< lg`), el componente `PowerChart` debe tener mayor prioridad visual que `VoltageGaugesCard`, ubicándose inmediatamente después de `LatestReadingCard`.
   - Secuencia en Mobile (`< lg`):
     1. `DeviceSelector` (`order-1` / `lg:order-1`)
     2. `LatestReadingCard` (`order-2` / `lg:order-2`)
     3. `PowerChart` (`order-3` / `lg:order-4`)
     4. `VoltageGaugesCard` (`order-4` / `lg:order-3`)
     5. `AlertsPanel` (`order-5` / `lg:order-5`)
     6. `EnergyChart` (`order-6` / `lg:order-6`)

2. **Distribución en Viewport Desktop (`lg:`):**
   - En pantallas grandes (`lg:`), se mantiene la estructura visual de 3 columnas:
     - Fila 1: `DeviceSelector` (col 1), `LatestReadingCard` (col 2), `VoltageGaugesCard` (col 3).
     - Fila 2: `PowerChart` (2 columnas `lg:col-span-2`), `AlertsPanel` (1 columna `lg:col-span-1`).
     - Fila 3: `EnergyChart` (3 columnas `lg:col-span-3`).

3. **Estructura de Grilla Unificada:**
   - Unificar los contenedores de tarjetas en una única grilla responsiva (`grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3`) con utilidades de `order-*` y `lg:order-*` de Tailwind CSS.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/DashboardView.spec.ts`:
   - Verifica que `PowerChart` posea las clases de orden responsivo `order-3` y `lg:order-4` (o `lg:col-span-2`).
   - Verifica que `VoltageGaugesCard` posea las clases de orden responsivo `order-4` y `lg:order-3`.
   - Verifica que todos los componentes requeridos del dashboard se rendericen correctamente.
