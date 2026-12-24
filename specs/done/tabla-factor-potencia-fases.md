# SPEC: Factor de Potencia por Fase y Limpieza de Neutro en Tabla (`PhaseReadingsTable`)

**Estado:** terminada · reemplazada en parte (fila de totales y neutro) por `specs/ui-por-rol.md`.

> **Documento:** `specs/done/tabla-factor-potencia-fases.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/PhaseReadingsTable.vue`
> - `tests/component/LatestReadingCard.spec.ts`

---

## 1. Requisitos Funcionales y de Diseño UI/UX

1. **Columna de Factor de Potencia ($\text{FP}$) por Fase:**
   - Ampliar la tabla de lecturas a 6 columnas:
     `Fase | Tensión | Amperaje | Pot. Activa | Pot. Reactiva | FP`
   - Para las fases $R, S, T$:
     - Si la fase tiene TI instalado y dato válido: `formatearFactorPotencia(fase.power_factor)`.
     - Si la fase no tiene TI instalado (ej: 2-TI) o dato nulo: `'—'`.
     - Data-attributes para pruebas: `data-test="factor-potencia-{R|S|T|N}"`.
   - Para el conductor Neutro ($N$):
     - Factor de potencia: `'—'` en `data-test="factor-potencia-N"`.
   - Para la fila totalizadora ($3\Phi$ en `<tfoot>`):
     - Factor de potencia total: `formatearFactorPotencia(instantanea.factor_potencia_total)` con `data-test="factor-potencia-total"`.

2. **Limpieza Visual del Conductor Neutro ($N$):**
   - Eliminar el badge flotante `Est.` de la columna de amperaje en la fila de Neutro.
   - La corriente de neutro se presenta como valor numérico limpio (ej: `45.20 A` o `'—'`) sin etiquetas que desalineen la columna.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/LatestReadingCard.spec.ts`:
   - Con datos `null`, renderiza `'—'` en `[data-test="factor-potencia-{R,S,T,N}"]` y en `[data-test="factor-potencia-total"]`.
   - Con datos válidos (`lecturaInstantanea`):
     - Muestra `0.99` en `[data-test="factor-potencia-R"]`, `[data-test="factor-potencia-S"]`, `[data-test="factor-potencia-T"]` y `[data-test="factor-potencia-total"]`.
     - Muestra `'—'` en `[data-test="factor-potencia-N"]`.
     - Verifica que NO exista el badge `[data-test="badge-estimado-N"]`.
   - Con configuración 2-TI (`"S,T"`):
     - Muestra `'—'` en `[data-test="factor-potencia-R"]` (fase sin TI).
     - Muestra `0.99` en `[data-test="factor-potencia-S"]` y `[data-test="factor-potencia-T"]`.
