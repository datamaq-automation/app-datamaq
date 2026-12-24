# SPEC: Agregación de Energía por Periodo (`granularity=day|month`) (`EnergyChart`, `telemetry.ts`, `telemetria.ts`, `DashboardView`)

**Estado:** terminada

> **Documento:** `specs/done/agregacion-energia-granularidad.md`  
> **Estado al escribirla:** `aprobado`  
> **Fecha:** 2026-09-02  
> **Módulos:**
>
> - `src/core/schemas/telemetria.ts`
> - `src/core/types/telemetria.ts`
> - `src/core/services/telemetry.ts`
> - `src/features/telemetria/stores/telemetria.ts`
> - `src/features/telemetria/composables/useTelemetryDashboard.ts`
> - `src/features/telemetria/views/DashboardView.vue`
> - `src/features/telemetria/components/EnergyChart.vue`
> - `tests/unit/schemas.test.ts`
> - `tests/unit/telemetry.test.ts`
> - `tests/unit/telemetriaStore.test.ts`
> - `tests/component/EnergyChart.spec.ts`
> - `tests/component/DashboardView.spec.ts`

---

## 1. Contexto y Objetivos

El backend (`datamaq-telemetry`) introdujo agregación nativa en el endpoint `GET /api/v1/telemetria/energy/{device_id}` mediante los parámetros `granularity=day|month` y `timezone` (default `America/Argentina/Buenos_Aires`).

La SPA debe migrar de visualizar lecturas crudas a renderizar **consumo real neto (deltas)** agrupados por día o mes:

- En `30d` (`granularity=day`, `days=30`), cada barra representa el consumo neto de un día calendario en la zona local.
- En `12m` (`granularity=month`, `days=365`), cada barra representa el consumo neto de un mes calendario en la zona local.
- El backend entrega las series en orden cronológico ascendente y asigna `energia_activa_neta_kwh: null` al primer periodo del rango (sin referencia anterior), el cual no debe renderizarse como barra.

---

## 2. Requisitos Técnicos y Contratos

### 2.1 Schemas y Tipos (`core/schemas/telemetria.ts`, `core/types/telemetria.ts`)

- `EnergiaAgregadaSchema`:
  ```typescript
  export const EnergiaAgregadaSchema = z.object({
    periodo: z.string(), // 'YYYY-MM-DD'
    energia_activa_neta_kwh: numeroNullable, // null = primer periodo sin referencia
  })
  ```
- `EnergiaAgregada`: tipo inferido de `EnergiaAgregadaSchema`.

### 2.2 Servicio REST (`core/services/telemetry.ts`)

- Función `listarEnergiasAgregadas(deviceId, granularidad, days?, timezone?)`:
  - `GET /api/v1/telemetria/energy/{deviceId}` con `params: { granularity: granularidad, timezone, ...(days !== undefined ? { days } : {}) }`.
  - Parseo con `parsearLista(EnergiaAgregadaSchema, data, 'telemetria/energy/agregada')`.
  - La serie se retorna directamente ya que el backend la entrega en orden ascendente.
- Se preserva `listarEnergias` para compatibilidad con lecturas crudas (`granularity=raw`).

### 2.3 Store Pinia (`features/telemetria/stores/telemetria.ts`)

- Estado: `energiasAgregadas: [] as EnergiaAgregada[]`.
- Acción: `cargarEnergiasAgregadas(deviceId, granularidad, days?, timezone?)`.

### 2.4 Composable y Vista (`useTelemetryDashboard.ts`, `DashboardView.vue`)

- `cargarHistorico` en `useTelemetryDashboard.ts` carga `telemetria.cargarEnergiasAgregadas(deviceId, 'day', 30)`.
- `DashboardView.vue` mapea el rango seleccionado a la granularidad del backend:
  - `30d` -> `granularity: 'day'`, `days: 30`.
  - `12m` -> `granularity: 'month'`, `days: 365`.
- Al cambiar el rango, invoca `telemetria.cargarEnergiasAgregadas(dispositivoId, granularidad, dias)`.

### 2.5 Gráfico de Energía (`EnergyChart.vue`)

- Prop `energias: EnergiaAgregada[]`.
- Filtra u omite elementos con `energia_activa_neta_kwh === null`.
- 1 barra por elemento válido.
- Etiquetas de fecha creadas con `new Date(periodo + 'T00:00:00')` en `es-AR` (sin desfasaje por UTC).
- KPIs: Consumo Total (suma de deltas) y Promedio por día/mes.
- Tooltip interactivo con `periodo` formateado y consumo en kWh.

---

## 3. Matriz de Pruebas (TDD)

1. `tests/unit/schemas.test.ts`:
   - `EnergiaAgregadaSchema` valida `{ periodo: '2026-09-01', energia_activa_neta_kwh: null }` y `{ periodo: '2026-09-02', energia_activa_neta_kwh: 5.0 }`.
   - Rechaza tipos incompatibles.
2. `tests/unit/telemetry.test.ts`:
   - `listarEnergiasAgregadas` invoca el endpoint con `granularity` y `timezone` por defecto `America/Argentina/Buenos_Aires`, pasando `days` si se especifica.
3. `tests/unit/telemetriaStore.test.ts`:
   - `cargarEnergiasAgregadas` almacena el resultado en `energiasAgregadas`.
4. `tests/component/EnergyChart.spec.ts`:
   - Renderiza 1 barra por día en `30d`.
   - Renderiza 1 barra por mes en `12m` sin reagrupación manual UTC.
   - Omite el primer periodo si `energia_activa_neta_kwh === null`.
   - Suma deltas reales en el KPI Consumo Total.
5. `tests/component/DashboardView.spec.ts`:
   - Al cambiar rango a `12m`, solicita granularidad `month` y 365 días.
