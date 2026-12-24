# SPEC: Selector de Rango Temporal en Gráfico de Potencia Activa (`PowerChart` & `DashboardView`)

**Estado:** terminada · reemplazada por `specs/done/granularidad-facturacion-powerchart.md`.

> **Documento:** `specs/done/selector-rango-powerchart.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/PowerChart.vue`
> - `src/features/telemetria/views/DashboardView.vue`
> - `src/features/telemetria/composables/useTelemetryDashboard.ts`
> - `tests/component/PowerChart.spec.ts`
> - `tests/component/DashboardView.spec.ts`

---

## 1. Requisitos Funcionales y de Diseño UI/UX

1. **Selector de Rango Temporal al Pie de `PowerChart.vue`:**
   - Incorporar una barra de botones compactos (_segmented control_) al pie del componente con las siguientes opciones:
     - **15 minutos:** valor `0.25`, selectores `data-test="rango-15m"`, etiquetas `"15m"` (mobile) / `"15 min"` (desktop). _(Agregado después de la aprobación original de esta spec — no estaba documentado.)_
     - **2 horas:** valor `2`, selectores `data-test="rango-2h"`, etiquetas `"2h"` (mobile) / `"2 horas"` (desktop).
     - **Día (24 horas):** valor `24`, selectores `data-test="rango-24h"`, etiquetas `"24h"` (mobile) / `"24 horas"` (desktop). (Activo por defecto).
     - **Semana (7 días):** valor `168`, selectores `data-test="rango-7d"`, etiquetas `"7d"` (mobile) / `"Semana"` (desktop).
   - Props y Emits:
     - `props.rangoHoras`: `number` (opcional, default `24`).
     - Eventos emitidos: `update:rangoHoras` y `cambiarRango(horas: number)`.
   - Al hacer clic en un rango, emite el evento y activa el estilo de selección visual.

2. **Formateo Inteligente del Eje X y Tooltip:**
   - Cuando el rango seleccionado es $\le 24$ horas: Formato de hora `HH:mm`.
   - Cuando el rango seleccionado es $> 24$ horas (ej. Semana): Formato de fecha y hora `DD/MM HH:mm` o `DD/MM` para diferenciar los días en el eje X y en el tooltip interactivo.

3. **Integración con `useTelemetryDashboard` y `DashboardView.vue`:**
   - En `useTelemetryDashboard`: Función o método `cambiarRangoPotencia(horas: number)` que llama a `telemetria.cargarInstantaneas(deviceId, horas)`.
   - En `DashboardView.vue`: Se enlaza `PowerChart` con `rangoHoras` y `@cambiar-rango`, y el título de la tarjeta se adapta según el rango:
     - 2 horas: `"Potencia activa (últimas 2 horas)"`
     - 24 horas: `"Potencia activa (últimas 24 horas)"`
     - 168 horas: `"Potencia activa (últimos 7 días)"`

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/PowerChart.spec.ts`:
   - Renderiza los 3 botones de rango temporal (`2 horas`, `24 horas`, `Semana`).
   - El botón de 24 horas está marcado como activo por defecto.
   - Al hacer clic en el botón de 2 horas o Semana, emite el evento `cambiarRango` y `update:rangoHoras` con los valores `2` y `168` respectivamente.
   - Formatea correctamente las marcas del eje X para rango diario vs semanal.
2. `tests/component/DashboardView.spec.ts`:
   - Renderiza el título de la tarjeta y permite cambiar de rango actualizando el histórico de potencia.
