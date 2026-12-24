# SPEC: Fase 2 de Tarifas — UI de Balance Contable, Semáforo ENRE y Recomendador CSC (Frontend)

**Estado:** en curso · **Falta:** que «Guardar Factura» guarde (el botón emite `guardar` y `FacturasView.vue` no lo escucha) y que el recomendador reciba datos (`RecomendadorCscCard` se usa sin `recomendacion`). La validación contable y el semáforo están hechos.

> **Documento:** `specs/fase-2-tarifas-y-analitica-economica.md`  
> **Iniciativa:** ↗ [Issue datamaq#171](https://github.com/datamaq-automation/datamaq/issues/171)  
> **Estado al escribirla:** `aprobado`  
> **Decisiones Asociadas:**
>
> - ↗ `decisions/2026-11-08_politica-ingesta-facturas-tres-canales.md` (repo padre)
> - ↗ `decisions/2026-11-08_regimen-penalizacion-reactiva-enre-628.md` (repo padre)
> - ↗ `decisions/2026-11-09_fuente-demanda-pico-historica-hibrida.md` (repo padre)  
>   **Módulos:**
> - `src/features/facturas/dominio/balanceContable.ts`
> - `src/features/facturas/components/FormularioCargaFactura.vue`
> - `src/features/telemetria/dominio/calidadEnergia.ts`
> - `src/features/telemetria/components/DispositivoLatestReading.vue`
> - `src/features/facturas/components/RecomendadorCscCard.vue`
> - `src/features/facturas/views/FacturasView.vue`
> - `tests/unit/dominio/balanceContable.test.ts`
> - `tests/component/FormularioCargaFactura.spec.ts`
> - `tests/component/RecomendadorCscCard.spec.ts`

---

## 1. Contexto y Objetivos

La Fase 2 de Tarifas unifica el tratamiento contable y normativo de la energía eléctrica en DataMaq, cubriendo tres pilares esenciales en el cliente web:

1. **Validación visual de balance contable:** Evitar el ingreso de datos distorsionados garantizando en tiempo real la ecuación de balance contable con tolerancia máxima de $1,00 ARS.
2. **Semáforo normativo Res. ENRE 628/2024:** Adecuar las alertas y tooltips de factor de potencia a los nuevos umbrales vigentes (verde $\ge 0,95$, amarillo preventivo $0,85 \le \text{FP} < 0,95$, rojo crítico $< 0,85$).
3. **Recomendador de Capacidad de Suministro Convenida (CSC):** Presentar la comparativa entre la potencia contratada actual y la óptima calculada con el ahorro anual proyectado en pesos, incluyendo el descargo legal determinista mandatario.

---

## 2. Requisitos de Implementación

### 2.1. Balance Contable (`src/features/facturas/dominio/balanceContable.ts` y `FormularioCargaFactura.vue`)

- Ecuación de validación:
  `Total Facturado == Cargos Potencia + Cargos Energía + Recargo Exceso + Penalización Reactiva + Otros Impuestos`
- Tolerancia máxima: `|diferencia| <= 1.00 ARS`.
- Si `|diferencia| <= 1.00`:
  - `esCuadrado = true`.
  - Muestra badge verde `"Balance Cuadrado"` (`data-test="badge-balance-cuadrado"`).
  - Botón `"Guardar Factura"` (`data-test="btn-guardar-factura"`) habilitado.
- Si `|diferencia| > 1.00`:
  - `esCuadrado = false`.
  - Muestra alerta roja (`data-test="alerta-discrepancia"`) con el detalle de la diferencia exacta en moneda local.
  - Botón `"Guardar Factura"` bloqueado (`disabled`).

### 2.2. Semáforo Factor de Potencia Res. ENRE 628/2024 (`DispositivoLatestReading.vue` / `calidadEnergia.ts`)

- **Verde (Conforme a Norma):** $\cos \phi \ge 0,95$. Tooltip: `"Conforme a Norma (Res. ENRE 628/2024)"`.
- **Amarillo (Alerta Preventiva):** $0,85 \le \cos \phi < 0,95$. Tooltip: `"Riesgo de penalización bajo Res. ENRE 628/2024"`.
- **Rojo (Penalización Activa):** $\cos \phi < 0,85$. Tooltip: `"Incumplimiento crítico de factor de potencia"`.

### 2.3. Card del Recomendador CSC (`src/features/facturas/components/RecomendadorCscCard.vue`)

- Indicadores numéricos principales:
  - CSC Actual (`data-test="csc-actual"`): en kW.
  - CSC Recomendada Óptima (`data-test="csc-optima"`): en kW.
  - Ahorro Anual Proyectado (`data-test="ahorro-anual-proyectado"`): en ARS con formato monetario.
- Descargo legal obligatorio al pie (`data-test="descargo-legal-recomendador"`):
  > _"Escenario Técnico Sugerido (Informativo). Simulación determinista basada en el historial registrado. No constituye asesoramiento legal vinculante ni orden de modificación contractual ante la distribuidora."_

---

## 3. Matriz de Pruebas (TDD)

1. `tests/unit/dominio/balanceContable.test.ts`:
   - Balance exacto ($0,00 diferencia) -> `esCuadrado = true`.
   - Balance con centavos dentro de tolerancia ($0,50 o $1,00) -> `esCuadrado = true`.
   - Balance con discrepancia superior ($1,01 o más) -> `esCuadrado = false` y reporta discrepancia exacta.
   - Manejo de entradas parciales o nulas.
2. `tests/component/FormularioCargaFactura.spec.ts`:
   - Renderiza inputs de conceptos y total facturado.
   - Muestra alerta roja y deshabilita botón guardar cuando la suma no cuadra (> $1,00).
   - Muestra badge verde "Balance Cuadrado" y habilita botón guardar cuando la suma cuadra (<= $1,00).
   - Emite evento submit al hacer clic en guardar con balance válido.
3. `tests/component/LatestReadingCard.spec.ts` / componente FP:
   - Tooltips y clases para $\ge 0,95$, $0,85 \le \text{FP} < 0,95$ y $< 0,85$.
4. `tests/component/RecomendadorCscCard.spec.ts`:
   - Renderiza CSC actual, CSC óptima y ahorro proyectado en ARS.
   - Contiene el descargo legal explícito inalterado.
