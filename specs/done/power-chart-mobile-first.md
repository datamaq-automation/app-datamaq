# SPEC: Gráfico de Potencia Activa Mobile-First (`PowerChart` & `DashboardView`)

**Estado:** terminada

> **Documento:** `specs/done/power-chart-mobile-first.md`  
> **Estado al escribirla:** `aprobado` — Superseded parcialmente: el título dejó de ser estático, ver
> `specs/done/selector-rango-powerchart.md`.
> **Módulos:**
>
> - `src/features/telemetria/views/DashboardView.vue`
> - `src/features/telemetria/components/PowerChart.vue`

---

## 1. Requisitos Funcionales

1. **Título del Contenedor en `DashboardView.vue`:**
   - La tarjeta contenedora de potencia activa debe titularse explícitamente `"Potencia activa (últimas 24 horas)"`.
     **Superseded:** el título pasó a ser dinámico según el rango seleccionado — ver
     `specs/done/selector-rango-powerchart.md`.

2. **Chips de Selección de Series Mobile-First en `PowerChart.vue`:**
   - En pantallas pequeñas (`< sm` / mobile), las etiquetas de los botones de serie deben ser compactas:
     - `Total` (con dot `bg-dm-primary`)
     - `R` (con dot `bg-[#854d0e]`)
     - `S` (con dot `bg-neutral-900`)
     - `T` (con dot `bg-red-500`)
   - En pantallas medianas y grandes (`sm:` / desktop), se muestran las etiquetas completas: `Total Trifásico`, `Fase R (Marrón)`, `Fase S (Negro)`, `Fase T (Rojo)`.
   - Área táctil optimizada con `px-2.5 py-1.5` y `touch-manipulation`.

3. **Soporte de Interacción Táctil (Touch Events) en `PowerChart.vue`:**
   - El SVG debe escuchar eventos de ratón y táctiles:
     - `@mousemove="alMoverMouse"`, `@mouseleave="alSalirMouse"`
     - `@touchstart.passive="alMoverTouch"`, `@touchmove.passive="alMoverTouch"`, `@touchend="alSalirMouse"`
   - Al deslizar el dedo por el gráfico, se calcula la posición X relativa al ancho del SVG y se activa la mira vertical (crosshair) y el tooltip con los valores de las series activas correspondientes al punto temporal.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/PowerChart.spec.ts`:
   - Renderiza las series y las etiquetas responsive (`Total`, `R`, `S`, `T` y sus versiones extendidas).
   - Maneja eventos de `touchstart` y `touchmove` para activar el tooltip en dispositivos táctiles móviles.
   - Maneja `touchend` para desactivar el hover/tooltip.
2. `tests/component/DashboardView.spec.ts`:
   - Verifica que el título de la tarjeta sea `"Potencia activa (últimas 24 horas)"`.
