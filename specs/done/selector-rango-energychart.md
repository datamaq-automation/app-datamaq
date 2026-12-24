# SPEC: Gráfico de Barras de Energía con Selector Temporal (30 Días / 12 Meses) (`EnergyChart` & `DashboardView`)

**Estado:** terminada

> **Documento:** `specs/done/selector-rango-energychart.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/EnergyChart.vue`
> - `src/features/telemetria/views/DashboardView.vue`
> - `src/features/telemetria/stores/telemetria.ts`
> - `tests/component/EnergyChart.spec.ts`
> - `tests/component/DashboardView.spec.ts`

---

## 1. Requisitos Funcionales y de Diseño UI/UX

1. **Transformación a Gráfico de Barras Interactivo (`EnergyChart.vue`):**
   - Renderizar barras SVG (`<rect>`) para cada período con bordes redondeados (`rx="2"` o `rx="3"`), color temático de energía (`fill-dm-success`) y feedback visual en hover/touch.
   - Grilla cartesiana con líneas horizontales discontinuas y etiquetas de escala en el eje Y formateadas con `formatearEnergia`.
   - Tooltip flotante interactivo con la fecha/período y el consumo en `kWh` o `MWh`.

2. **Selector de Ventana Temporal al Pie:**
   - Botones tipo _segmented control_ con dos opciones:
     - **30 días:** valor `'30d'` (o `30`), selectores `data-test="rango-energia-30d"`, etiquetas `"30d"` (mobile) / `"30 días"` (desktop). (Activo por defecto).
     - **12 meses:** valor `'12m'` (o `365`), selectores `data-test="rango-energia-12m"`, etiquetas `"12m"` (mobile) / `"12 meses"` (desktop).
   - Props y Emits:
     - `props.rango`: `'30d' | '12m'` (default `'30d'`).
     - Eventos emitidos: `update:rango` y `cambiarRango(rango: '30d' | '12m', dias: number)`.

3. **Agrupación y Formateo Inteligente (Diario vs Mensual):**
   - En modo `30 días`:
     - 1 barra por cada registro diario (hasta 30 barras).
     - Eje X: marcas con formato `DD/MM`.
     - Tooltip: `DD/MM/YYYY`.
   - En modo `12 meses`:
     - Agrupa automáticamente las lecturas por mes (`YYYY-MM`) sumando los consumos diarios si vienen desglosados, o mostrando los 12 meses directamente.
     - Eje X: marcas con nombre o abreviatura del mes (`Ene`, `Feb`, `Mar`, etc., o `MM/YY`).
     - Tooltip: Mes y año (ej: `Agosto 2026`).

4. **KPI Consolidado del Período:**
   - Muestra el consumo total acumulado del período (`data-test="energia-total-periodo"`) y el promedio (`data-test="energia-promedio-periodo"`).

5. **Integración con `DashboardView.vue`:**
   - Título adaptativo de la tarjeta:
     - 30 días: `"Energía (últimos 30 días)"` (o `"Energía activa (últimos 30 días)"`).
     - 12 meses: `"Energía (últimos 12 meses)"` (o `"Energía activa (últimos 12 meses)"`).
   - Al cambiar de rango, invoca `telemetria.cargarEnergias(dispositivoId, dias)`.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/EnergyChart.spec.ts`:
   - Muestra mensaje "Sin datos" cuando la lista de energías está vacía.
   - Con datos presentes, renderiza barras SVG (`rect`) con valores calculados.
   - Renderiza los botones de rango (`30 días` y `12 meses`), con `30 días` activo por defecto.
   - Al hacer clic en `12 meses`, emite el evento `cambiarRango` con `'12m'` y `365`, y adapta las barras/etiquetas a agrupación mensual.
   - Muestra el KPI total y promedio formateado.
2. `tests/component/DashboardView.spec.ts`:
   - Verifica la integración del componente con el dashboard y el cambio de rango.
