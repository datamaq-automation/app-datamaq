# Especificación Técnica: Métricas OEE de Disponibilidad de Máquinas

**Fecha:** 2026-09-07  
**Estado:** Aprobado — Nota: el alcance de esta spec (solo Disponibilidad/Availability) fue
extendido por la feature de gestión de Máquinas (CRUD, calibración vía histograma) — ver
`docs/informe-frontend-backend-maquinas-oee.md`. Performance y Quality del OEE siguen sin
implementar.  
**Módulo:** `src/features/disponibilidad/` / `src/core/schemas/disponibilidad.ts`

---

## 1. Trinomio de Valor y Contexto Operativo

1. **Visibilidad Operativa:** Brindar al supervisor y personal de mantenimiento un indicador instantáneo y confiable de la Disponibilidad técnica (primer pilar del OEE - Overall Equipment Effectiveness) y confiabilidad electromecánica (MTBF / MTTR).
2. **Backend SSOT:** Todos los cálculos temporales pesados e integración de estados de máquina se realizan en el backend `datamaq-telemetry` (`GET /api/v1/disponibilidad/maquinas/{maquina_id}/metricas-oee`). La SPA actúa como thin-client para visualización y filtrado temporal.
3. **Resiliencia Industrial:** Manejo estricto de ventanas temporales (días, ISO 8601 UTC) con validación Zod defensiva.

---

## 2. Contrato de API (Backend ➔ Frontend)

- **Endpoint:** `GET /api/v1/disponibilidad/maquinas/{maquina_id}/metricas-oee`
- **Headers:** `Authorization: Bearer <JWT>`
- **Query Params:**
  - `desde` _(opcional, string ISO 8601 UTC)_
  - `hasta` _(opcional, string ISO 8601 UTC)_
  - `dias` _(opcional, entero 1 a 90, default 7)_
- **Respuesta:** `200 OK`

```json
{
  "maquina_id": "maq-prensa-01",
  "periodo_inicio": "2026-08-31T11:15:00Z",
  "periodo_fin": "2026-09-07T11:15:00Z",
  "tiempo_total_segundos": 604800.0,
  "tiempo_marcha_segundos": 423360.0,
  "tiempo_parada_programada_segundos": 86400.0,
  "tiempo_parada_no_programada_segundos": 95040.0,
  "disponibilidad_oee_porcentaje": 81.67,
  "mtbf_horas": 46.8,
  "mttr_horas": 10.5,
  "cantidad_paradas_no_programadas": 4,
  "cantidad_paradas_programadas": 2,
  "cantidad_ciclos_marcha": 6
}
```

---

## 3. Schemas y Tipos TypeScript

### `src/core/schemas/disponibilidad.ts`

```typescript
import { z } from 'zod'

export const MetricasOEEResponseSchema = z.object({
  maquina_id: z.string().min(1),
  periodo_inicio: z.string(),
  periodo_fin: z.string(),
  tiempo_total_segundos: z.number().nonnegative(),
  tiempo_marcha_segundos: z.number().nonnegative(),
  tiempo_parada_programada_segundos: z.number().nonnegative(),
  tiempo_parada_no_programada_segundos: z.number().nonnegative(),
  disponibilidad_oee_porcentaje: z.number().min(0).max(100),
  mtbf_horas: z.number().nonnegative().nullable(),
  mttr_horas: z.number().nonnegative().nullable(),
  cantidad_paradas_no_programadas: z.number().int().nonnegative(),
  cantidad_paradas_programadas: z.number().int().nonnegative(),
  cantidad_ciclos_marcha: z.number().int().nonnegative(),
})

export const MetricasOEEFiltroSchema = z.object({
  desde: z.string().optional(),
  hasta: z.string().optional(),
  dias: z.number().int().min(1).max(90).optional(),
})
```

---

## 4. Clasificación Normativa Industrial OEE

- **Clase Mundial ($\ge 85\%$):** Color Verde (`text-dm-success`, `bg-dm-success/15`).
- **Aceptable / Típico ($70\% \le \text{OEE} < 85\%$):** Color Amarillo/Ámbar (`text-dm-warning`, `bg-dm-warning/15`).
- **Crítico / Ineficiente ($< 70\%$):** Color Rojo (`text-dm-danger`, `bg-dm-danger/15`).

---

## 5. Arquitectura de Componentes

1. **`OeeGauge.vue`:** Componente visual semi-circular SVG con aguja o arco de progreso indicando la disponibilidad porcentual y categoría normativa.
2. **`KpiCardsOee.vue`:** Tarjetas con MTBF (horas), MTTR (horas), Paradas No Programadas y Tiempo de Marcha vs Paradas.
3. **`DesgloseTiemposBar.vue`:** Barra de distribución horizontal acumulada (100% del tiempo total):
   - Verde: Marcha efectiva.
   - Azul/Gris: Parada Programada (mantenimiento/turnos).
   - Rojo/Naranja: Parada No Programada (averías/fallas).
4. **`MetricasOeePanel.vue`:** Contenedor unificado con selector rápido de ventana temporal (7, 15, 30 días) y actualización reactiva.

---

## 6. Matriz de Pruebas (TDD)

| Test ID | Nivel     | Archivo                                          | Caso de Prueba                                                                                          |
| ------- | --------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| T1      | Unit      | `tests/unit/disponibilidad.schema.test.ts`       | Valida payload completo de métricas OEE; tolera MTBF/MTTR nulos cuando no hubo fallas.                  |
| T2      | Unit      | `tests/unit/disponibilidad.service.test.ts`      | Llama `GET /api/v1/disponibilidad/maquinas/{id}/metricas-oee` con parámetros de query y parsea con Zod. |
| T3      | Unit      | `tests/unit/disponibilidad.store.test.ts`        | Manejo de estados (cargando, error, datos), selector de días reactivo.                                  |
| T4      | Component | `tests/component/MetricasOeePanel.spec.ts` | Renderizado de Gauge, KPIs y selector de rango de días.                                                 |
