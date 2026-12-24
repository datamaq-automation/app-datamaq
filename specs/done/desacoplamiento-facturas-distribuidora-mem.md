# Spec: Desacoplamiento de Facturas Distribuidora (Red) y Liquidación MEM (CAMMESA) en UI/UX y Backend

**Estado:** terminada

> **Documento:** `specs/done/desacoplamiento-facturas-distribuidora-mem.md`  
> **Estado al escribirla:** `cerrada` (2026-10-02; adoptado desde el repo padre `../specs/done/desacoplamiento-facturas-distribuidora-mem.md` y decisión `../decisions/2026-10-02_desacoplamiento-facturas-distribuidora-mem.md`)  
> **Fecha:** 2026-10-02  
> **Módulos:**
>
> - `src/core/types/facturas.ts`
> - `src/core/dominio/agruparFacturas.ts`
> - `src/features/facturas/components/DetalleFacturaPeriodo.vue`
> - `src/features/facturas/components/TablaHistoricoFacturas.vue`
> - `tests/unit/dominio/agruparFacturas.test.ts`
> - `tests/component/DetalleFacturaPeriodo.spec.ts`
> - `tests/component/TablaHistoricoFacturas.spec.ts`

---

## 1. Objetivo y Contexto (adoptado del padre)

**Objetivo:**  
Desacoplar la experiencia de usuario (UI/UX) y el modelo de dominio en `app-datamaq` para que las facturas de la distribuidora de red física (EDELAP) y las liquidaciones del Mercado Eléctrico Mayorista (CAMMESA) se visualicen como comprobantes independientes, auditables y con conciliación matemática propia al centavo, manteniendo al mismo tiempo una cabecera consolidada con el costo eléctrico mensual total de la planta y la tarifa integral mayorista en $/kWh.

**Alcance:**

- Actualizar dominio y DTOs (`src/core/dominio/agruparFacturas.ts`, `src/core/types/facturas.ts`):
  - Extender `FacturaPeriodoDTO` para preservar la lista de documentos originales (`documentos: FacturaDistribuidoraDocumentoDTO[]`) junto con las partidas financieras segregadas de potencia y energía:
    - Partidas EDELAP (potencia/peaje): `importeNetoPotenciaArs`, `importeImpuestosPotenciaArs`, `importeTotalPotenciaArs`.
    - Partidas CAMMESA (energía/abastecimiento): `importeNetoEnergiaArs`, `importeImpuestosEnergiaArs`, `importeTotalEnergiaArs`.
    - Consolidado mensual: `importeTotalConsolidadoArs` (y retrocompatibilidad con `importeTotalArs`).
  - En `agruparFacturasPorPeriodo`: mapear determinísticamente las partidas de cada documento según `tipoDato === 'potencia'` y `tipoDato === 'energia'`, preservando los documentos crudos sin colisiones ni sobreescrituras ciegas.
- Rediseñar `src/features/facturas/components/DetalleFacturaPeriodo.vue`:
  - **Cabecera Consolidada:** Costo eléctrico mensual total (`importeTotalConsolidadoArs`), tarifa integral mayorista ($/kWh), navegación entre períodos y botón de cierre.
  - **Tarjeta 1 — Distribuidora de Red (EDELAP):**
    - Identificación: Proveedor, Nº Factura, Tarifa T5M12, Días facturados.
    - Demanda de Potencia: Tabla Punta / Fuera de Punta (Contratada, Adquirida, Excesos destacados).
    - Energía Registrada en MT: Activa (MWh) y Reactiva (MVArh).
    - Desglose Contable cerrado al centavo: Cargo por potencia y peaje, Subtotal neto servicio eléctrico, Impuestos y tasas provinciales/municipales (IVA, Ley 11.769, Ley 11.969, tasa de alumbrado), y Total Factura Distribuidora.
  - **Tarjeta 2 — Mercado Eléctrico Mayorista (CAMMESA):**
    - Identificación: Proveedor, Nº Liquidación, Días facturados.
    - Energía Facturada: Activa total y por franjas (Punta, Resto, Valle).
    - Desglose Regulatorio MEM cerrado al centavo: Energía spot, Potencia MEM, Adicionales MEM (reserva fría), Transporte SADI, MATER/Otros, Subtotal neto MEM, Impuestos (IVA 27%, FNEE Ley 24.065), y Total Liquidación Mayorista.
    - Tarifas unitarias: Monómica spot vs. Integral mayorista en $/kWh.
- Rediseñar `src/features/facturas/components/TablaHistoricoFacturas.vue`:
  - Segregar columnas de importes: `Peaje Red (EDELAP)`, `Energía MEM (CAMMESA)` y `Total Período` para auditoría inmediata.
- Actualizar y robustecer tests unitarios y de componentes:
  - `tests/unit/dominio/agruparFacturas.test.ts`
  - `tests/component/DetalleFacturaPeriodo.spec.ts`
  - `tests/component/TablaHistoricoFacturas.spec.ts`

**Fuera de alcance:**

- Modificar la lógica de gráficos cronológicos de energía y potencia (consumen las series ya agregadas por período).
- Modificar el flujo de selección por URL (`plantaId` y `periodo` en path/query).

**Certezas verificadas en este repo:**

- `src/core/types/facturas.ts`: tipos y contratos DTO.
- `src/core/dominio/agruparFacturas.ts`: agrupación por período.
- `src/features/facturas/components/DetalleFacturaPeriodo.vue`: componente de detalle.
- `src/features/facturas/components/TablaHistoricoFacturas.vue`: tabla histórica de comprobantes.
- Balance contable cerrado en backend (`datamaq-telemetry` y `datamaq-data`, commits `d2ec092`..`e33caf9` y `bac4994`).

---

## 2. Dominio & Arquitectura FSD

La arquitectura de la solución se estructura respetando Feature-Sliced Design (FSD) y Clean Architecture:

1. **Capa Core / Tipos (`src/core/types/facturas.ts`):**
   - El contrato `FacturaPeriodoDTO` modela la vista de negocio agregada a nivel de período contable.
   - Para evitar la pérdida de información que provocaba el aplanamiento de campos idénticos (`importeNetoArs`, `importeImpuestosArs`, `importeTotalArs`), se definen propiedades segregadas con tipado estricto `number | null`, junto con `documentos: FacturaDistribuidoraDocumentoDTO[]` que almacena los comprobantes crudos para auditoría y trazabilidad.

2. **Capa Core / Dominio (`src/core/dominio/agruparFacturas.ts`):**
   - Función pura `agruparFacturasPorPeriodo`: mapea determinísticamente los documentos dividiéndolos por `tipoDato === 'potencia'` y `tipoDato === 'energia'`.
   - Se alimenta `importeNetoPotenciaArs`, `importeImpuestosPotenciaArs` e `importeTotalPotenciaArs` exclusivamente desde el documento de potencia (EDELAP).
   - Se alimenta `importeNetoEnergiaArs`, `importeImpuestosEnergiaArs` e `importeTotalEnergiaArs` exclusivamente desde el documento de energía (CAMMESA).
   - Se consolida `importeTotalConsolidadoArs` como la suma exacta de los importes totales de los documentos presentes en el período (`docs.reduce((acc, d) => acc + d.importeTotalArs, 0)`), manteniendo retrocompatibilidad en `importeTotalArs`.

3. **Capa Features / UI (`src/features/facturas/components/`):**
   - `DetalleFacturaPeriodo.vue`: Se divide visual y estructuralmente en dos tarjetas independientes (`data-test="tarjeta-distribuidora"` y `data-test="tarjeta-mayorista-mem"`), antecedidas por una cabecera consolidada (`data-test="cabecera-consolidada"`).
     - Cada tarjeta actúa como el reflejo fiel del comprobante real emitido por cada persona jurídica.
     - Cumplimiento WCAG 2.1 AA: contraste cromático superior a 4.5:1, etiquetas `<dt>` y `<dd>` semánticas, estados accesibles y navegación por teclado íntegra.
   - `TablaHistoricoFacturas.vue`: Exhibe columnas dedicadas para `Peaje Red (EDELAP)`, `Energía MEM (CAMMESA)` y `Total Período`, permitiendo contrastar la evolución de ambos componentes tarifarios a lo largo de los meses.

---

## 3. Casos de Uso & DTOs

### 3.1. Extensión de `FacturaPeriodoDTO`

| Propiedad DTO                 | Tipo TS                              | Origen / Mapeo                          | Descripción Funcional                              |
| :---------------------------- | :----------------------------------- | :-------------------------------------- | :------------------------------------------------- |
| `documentos`                  | `FacturaDistribuidoraDocumentoDTO[]` | `[...docs]`                             | Comprobantes crudos originales del período.        |
| `importeNetoPotenciaArs`      | `number \| null`                     | `potencia?.importeNetoArs ?? null`      | Subtotal neto gravado servicio eléctrico EDELAP.   |
| `importeImpuestosPotenciaArs` | `number \| null`                     | `potencia?.importeImpuestosArs ?? null` | Impuestos y tasas provinciales/municipales EDELAP. |
| `importeTotalPotenciaArs`     | `number \| null`                     | `potencia?.importeTotalArs ?? null`     | Total a pagar primer vencimiento EDELAP.           |
| `importeNetoEnergiaArs`       | `number \| null`                     | `energia?.importeNetoArs ?? null`       | Subtotal neto gravado abastecimiento CAMMESA.      |
| `importeImpuestosEnergiaArs`  | `number \| null`                     | `energia?.importeImpuestosArs ?? null`  | IVA 27% + FNEE Ley 24.065 CAMMESA.                 |
| `importeTotalEnergiaArs`      | `number \| null`                     | `energia?.importeTotalArs ?? null`      | Total liquidación mayorista CAMMESA.               |
| `importeTotalConsolidadoArs`  | `number`                             | `sum(docs.importeTotalArs)`             | Costo eléctrico integral de la planta en el mes.   |

### 3.2. Conciliación y Desglose Visual en UI

#### A. Tarjeta Distribuidora de Red (EDELAP)

- **Proveedor:** `factura.proveedorPotencia` (ej. "EDELAP")
- **Nº Factura:** `factura.numeroFacturaPotencia`
- **Tarifa y Días:** `factura.tarifa`, `factura.diasFacturados`
- **Demanda y Potencia:** Contratada, Adquirida, Excesos (Punta y Fuera de Punta).
- **Medición MT:** Energía Registrada Activa (MWh) y Reactiva (MVArh).
- **Conciliación Contable EDELAP:**
  - Cargo por potencia y peaje MT: `factura.importePotenciaArs`
  - Subtotal neto distribución: `factura.importeNetoPotenciaArs`
  - Impuestos y tasas provinciales/municipales: `factura.importeImpuestosPotenciaArs`
  - **Total Comprobante EDELAP:** `factura.importeTotalPotenciaArs`
  - Balance verificado: `importeNetoPotenciaArs + importeImpuestosPotenciaArs == importeTotalPotenciaArs`.

#### B. Tarjeta Liquidación Mayorista MEM (CAMMESA)

- **Proveedor:** `factura.proveedorEnergia` (ej. "CAMMESA")
- **Nº Liquidación:** `factura.numeroFacturaEnergia`
- **Días:** `factura.diasFacturados`
- **Energía Facturada:** Activa total y por franjas (Punta, Resto, Valle).
- **Conciliación Contable CAMMESA:**
  - Energía spot pura: `factura.importeEnergiaArs`
  - Potencia MEM: `factura.importePotenciaMemArs`
  - Adicionales MEM: `factura.importeAdicionalesMemArs`
  - Transporte SADI: `factura.importeTransporteMemArs`
  - Otros cargos MEM (MATER/Adm): `factura.importeOtrosCargosMemArs`
  - Subtotal neto MEM: `factura.importeNetoEnergiaArs`
  - Impuestos MEM (IVA 27%, FNEE): `factura.importeImpuestosEnergiaArs`
  - **Total Liquidación CAMMESA:** `factura.importeTotalEnergiaArs`
  - Balance verificado: `importeNetoEnergiaArs + importeImpuestosEnergiaArs == importeTotalEnergiaArs`.
- **Tarifas unitarias:** Tarifa spot monómica (`valorEnergiaArsKwhPromedio`) y Tarifa integral mayorista (`valorEnergiaIntegralArsKwh`).

#### C. Tabla Histórico de Facturas

Columnas:

1. `Período`
2. `Distribuidora`
3. `Tarifa`
4. `Energía facturada`
5. `Energía registrada (medidor distrib.)`
6. `Contratada (Punta / F.P.)`
7. `Adquirida (Punta / F.P.)`
8. `Excedida (Punta / F.P.)`
9. `Peaje Red (EDELAP)`
10. `Energía MEM (CAMMESA)`
11. `Total Período`

---

## 4. Matriz de Pruebas (RED Suite)

| ID      | Archivo de Prueba                                | Escenario de Verificación                                                                                                        |
| :------ | :----------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| **T1**  | `tests/unit/dominio/agruparFacturas.test.ts`     | Agrupa y segrega partidas independientes para EDELAP (`importeNetoPotenciaArs`, etc.) y CAMMESA (`importeNetoEnergiaArs`, etc.). |
| **T2**  | `tests/unit/dominio/agruparFacturas.test.ts`     | Preserva array `documentos` con los comprobantes crudos originales.                                                              |
| **T3**  | `tests/unit/dominio/agruparFacturas.test.ts`     | Calcula `importeTotalConsolidadoArs` como la suma exacta de los totales.                                                         |
| **T4**  | `tests/unit/dominio/agruparFacturas.test.ts`     | Período con un solo tipo de documento deja las partidas del otro tipo en `null`.                                                 |
| **T5**  | `tests/component/DetalleFacturaPeriodo.spec.ts`  | Renderiza cabecera consolidada con el costo mensual total consolidado.                                                           |
| **T6**  | `tests/component/DetalleFacturaPeriodo.spec.ts`  | Renderiza Tarjeta EDELAP independiente con su balance contable cerrado (`neto + impuestos == total`).                            |
| **T7**  | `tests/component/DetalleFacturaPeriodo.spec.ts`  | Renderiza Tarjeta CAMMESA independiente con su desglose regulatorio y balance cerrado.                                           |
| **T8**  | `tests/component/DetalleFacturaPeriodo.spec.ts`  | Renderiza estado vacío específico en la tarjeta del comprobante faltante cuando solo se cargó uno.                               |
| **T9**  | `tests/component/TablaHistoricoFacturas.spec.ts` | Segrega columnas `Peaje Red (EDELAP)`, `Energía MEM (CAMMESA)` y `Total Período`.                                                |
| **T10** | `tests/component/TablaHistoricoFacturas.spec.ts` | Muestra importes correspondientes en cada columna o `—` cuando no aplica.                                                        |

---

## 5. Desglose de Commits Atómicos Planificados

1. `test(facturas): agregar pruebas para agrupacion desacoplada y desglose de importes independientes`
   - Pruebas RED en `tests/unit/dominio/agruparFacturas.test.ts`, `tests/component/DetalleFacturaPeriodo.spec.ts` y `tests/component/TablaHistoricoFacturas.spec.ts`.
2. `feat(facturas): extender FacturaPeriodoDTO y agruparFacturas para segregar comprobantes EDELAP y CAMMESA`
   - Extensión de tipos en `src/core/types/facturas.ts` e implementación en `src/core/dominio/agruparFacturas.ts`.
3. `feat(ui): rediseñar DetalleFacturaPeriodo en tarjetas independientes con balance contable y cabecera consolidada`
   - Rediseño del componente en `src/features/facturas/components/DetalleFacturaPeriodo.vue`.
4. `feat(ui): segregar columnas de importes por proveedor en TablaHistoricoFacturas`
   - Actualización de columnas en `src/features/facturas/components/TablaHistoricoFacturas.vue`.
5. `docs(facturas): spec cerrada para desacoplamiento UI/UX en app-datamaq`
   - Cierre formal del documento de especificación.

---

## 6. Criterios del Gauntlet

- **Lint:** `npm run lint` (0 errores, 0 warnings).
- **Tipado estático:** `npm run type-check` (`vue-tsc --noEmit` sin errores).
- **Formato:** `npm run format:check` (Prettier 100% conforme).
- **Arquitectura:** `node test_architecture.mjs` (Reglas FSD sin transgresiones).
- **Tests unitarios y de componentes:** `npm run test:unit` (100% tests pasando).
- **Build de producción:** `npm run build` (compilación limpia sin advertencias críticas).
