# SPEC: Visualización de Potencia Trifásica Total y Factor de Potencia (`LatestReadingCard` & `PhaseReadingsTable`)

**Estado:** terminada · reemplazada en parte (fila de totales) por `specs/ui-por-rol.md`.

> **Documento:** `specs/done/kpi-potencia-trifasica.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/LatestReadingCard.vue`
> - `src/features/telemetria/components/PhaseReadingsTable.vue`
> - `tests/component/LatestReadingCard.spec.ts`

---

## 1. Requisitos Funcionales y de Diseño UI/UX

1. **Banner de KPIs Principales en `LatestReadingCard.vue`:**
   - Incorporar un panel superior de 2 métricas destacadas (_Hero Stat Summary_) antes de la tabla de fases:
     - **Potencia Activa 3Φ (Pot III):**
       - Etiqueta: `"Potencia Activa 3Φ (Pot III)"`.
       - Selector: `data-test="kpi-potencia-trifasica"`.
       - Valor: Formateado con `formatearPotencia(instantanea?.potencia_activa_total_W)`.
     - **Factor de Potencia (FP):**
       - Etiqueta: `"Factor de Potencia (FP)"`.
       - Selector: `data-test="kpi-factor-potencia"`.
       - Valor: Formateado con `formatearFactorPotencia(instantanea?.factor_potencia_total)`.
       - Indicador de estado según rango normativo:
         - $\text{FP} \ge 0.95$: Óptimo (`text-dm-success`).
         - $0.85 \le \text{FP} < 0.95$: Advertencia (`text-dm-warning`).
         - $\text{FP} < 0.85$: Crítico/Penalización (`text-dm-danger`).
         - `null`: `text-dm-text-muted` con valor `'—'`.

2. **Fila Totalizadora Trifásica en `PhaseReadingsTable.vue` (`<tfoot>`):**
   - Añadir una fila consolidada de cierre en la tabla de fases:
     - **Fase:** Badge distintivo `3Φ` con borde y fondo atenuado.
     - **Tensión:** Promedio aritmético de las tensiones activas ($V_{\text{prom}}$) con selector `data-test="tension-total"`.
     - **Amperaje:** `'—'` con selector `data-test="corriente-total"`.
     - **Pot. Activa:** `potencia_activa_total_W` formateada con selector `data-test="potencia-activa-total"`.
     - **Pot. Reactiva:** `potencia_reactiva_total_VAR` formateada con selector `data-test="potencia-reactiva-total"`.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/LatestReadingCard.spec.ts`:
   - Con datos `null`, renderiza `'—'` en los KPIs de Potencia 3Φ y Factor de Potencia, así como en la fila totalizadora.
   - Con datos válidos de telemetría:
     - Muestra el valor de `potencia_activa_total_W` formateado (ej: `'755.0 W'`) en `[data-test="kpi-potencia-trifasica"]` y en `[data-test="potencia-activa-total"]`.
     - Muestra el `factor_potencia_total` (ej: `'0.99'`) en `[data-test="kpi-factor-potencia"]`.
     - Muestra el promedio de tensión y la potencia reactiva total en la fila `<tfoot>` (`[data-test="tension-total"]` y `[data-test="potencia-reactiva-total"]`).
