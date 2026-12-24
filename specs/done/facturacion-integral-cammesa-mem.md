# SPEC: Facturación Integral CAMMESA (MEM) y Desglose Regulatorio

**Estado:** terminada

> **Documento:** `specs/done/facturacion-integral-cammesa-mem.md`  
> **Estado al escribirla:** `aprobado` (2026-10-02; adoptado desde el repo padre `../specs/done/facturacion-integral-cammesa-mem.md` y decisión `../decisions/2026-10-01_facturacion-integral-cammesa-mem.md`)  
> **Fecha:** 2026-10-02  
> **Módulos:**
>
> - `src/core/schemas/facturas.ts`
> - `src/core/types/facturas.ts`
> - `src/core/dominio/agruparFacturas.ts`
> - `src/features/facturas/components/DetalleFacturaPeriodo.vue`
> - `tests/unit/facturasSchemas.test.ts`
> - `tests/unit/dominio/agruparFacturas.test.ts`
> - `tests/component/DetalleFacturaPeriodo.spec.ts`

---

## 1. Objetivo y Contexto (adoptado del padre)

**Objetivo:**  
Actualizar los contratos DTO de facturas y los componentes visuales (`DetalleFacturaPeriodo.vue`, `agruparFacturas.ts`, etc.) para incorporar el desglose regulatorio mayorista del MEM (potencia MEM, adicionales MEM, transporte SADI, otros cargos e impuestos), reconciliar contablemente los subtotales para que sumen exactamente el importe total facturado, y exhibir de forma transparente la tarifa monómica spot junto a la tarifa integral de energía en $/kWh.

**Alcance:**

- Actualizar esquemas Zod y tipos TypeScript:
  - `src/core/schemas/facturas.ts`: incorporar en `FacturaDistribuidoraDocumentoSchema` los 8 campos opcionales del MEM (`potenciaAdquiridaMemKw`, `importePotenciaMemArs`, `importeAdicionalesMemArs`, `importeTransporteMemArs`, `importeOtrosCargosMemArs`, `importeNetoArs`, `importeImpuestosArs`, `valorEnergiaIntegralArsKwh`).
  - `src/core/types/facturas.ts`: extender `FacturaDistribuidoraDocumentoDTO` y `FacturaPeriodoDTO`.
- Actualizar dominio de agregación:
  - `src/core/dominio/agruparFacturas.ts`: mapear los campos MEM desde el documento `tipoDato === 'energia'` hacia `FacturaPeriodoDTO`.
- Evolucionar la UI en `src/features/facturas/components/DetalleFacturaPeriodo.vue`:
  - En la sección "Importes", cuando la factura contenga cargos mayoristas del MEM (`factura.proveedorEnergia === 'CAMMESA'` o campos MEM no nulos):
    - Desglosar claramente:
      - Cargo por potencia distribuidora (EDELAP): `importePotenciaArs`
      - Cargo por energía spot MEM: `importeEnergiaArs`
      - Cargo por potencia MEM: `importePotenciaMemArs`
      - Cargos adicionales MEM: `importeAdicionalesMemArs`
      - Transporte SADI: `importeTransporteMemArs`
      - Otros cargos MEM (MATER, Comercialización): `importeOtrosCargosMemArs`
      - Subtotal neto: `importeNetoArs`
      - Impuestos y tasas (IVA, FNEE): `importeImpuestosArs`
      - Total período (con impuestos): `importeTotalArs`
  - Exponer ambas tarifas de energía en el bloque de valor:
    - Tarifa spot monómica: `valorEnergiaArsKwhPromedio` ($/kWh).
    - Tarifa integral mayorista: `valorEnergiaIntegralArsKwh` ($/kWh).
  - Mantener la presentación clásica compacta para facturas tradicionales donde no existen cargos MEM discriminados (retrocompatibilidad).
- Tests unitarios y de componentes:
  - `tests/unit/facturasSchemas.test.ts`: verificar parseo y defaults resilientes de los 8 campos MEM.
  - `tests/unit/dominio/agruparFacturas.test.ts`: verificar agregación de campos MEM desde documento `energia`.
  - `tests/component/DetalleFacturaPeriodo.spec.ts`: verificar renderizado del desglose mayorista y conciliación de importes.

**Fuera de alcance:**

- Modificar el backend en `datamaq-telemetry` (ya implementado y probado en commits `dc78334`..`76d543b`).

**Certezas verificadas en este repo:**

- Schema: `src/core/schemas/facturas.ts`.
- Tipos: `src/core/types/facturas.ts`.
- Dominio: `src/core/dominio/agruparFacturas.ts`.
- Componente: `src/features/facturas/components/DetalleFacturaPeriodo.vue`.
- Contrato DTO del backend verificado en `datamaq-telemetry/src/application/dtos/sge_dto.py:237-275`.

---

## 2. Arquitectura FSD & Dominio

La solución respeta estrictamente los principios de Feature-Sliced Design (FSD) y Clean Architecture:

1. **Capa Core / Esquemas (`src/core/schemas/facturas.ts`):**
   - El esquema `FacturaDistribuidoraDocumentoSchema` es la frontera de validación en tiempo de ejecución de las respuestas de la API (`/api/v1/sge/plantas/{planta_id}/facturas-distribuidora`).
   - Se incorporan los 8 campos del desglose MEM con `z.number().nullable().default(null)`. Esta regla de resiliencia garantiza que respuestas de backends heredados o documentos de potencia pura sigan siendo perfectamente válidos sin fallar el parseo.

2. **Capa Core / Tipos (`src/core/types/facturas.ts`):**
   - `FacturaDistribuidoraDocumentoDTO`: tipo que modela el documento individual devuelto por el servicio REST.
   - `FacturaPeriodoDTO`: modelo agregado a nivel período consumido por las features de visualización (gráficos, tablas, paneles de detalle). Extendido con los mismos 8 campos para mantener la homogeneidad del contrato.

3. **Capa Core / Dominio (`src/core/dominio/agruparFacturas.ts`):**
   - Función pura `agruparFacturasPorPeriodo`: toma la lista de `FacturaDistribuidoraDocumentoDTO` y consolida por período.
   - Los campos regulatorios mayoristas se originan en el documento de liquidación de energía (`tipoDato === 'energia'`, típicamente emitido por CAMMESA). La función mapea de forma segura estos 8 campos desde `energia?.campo ?? null`. Si el período no cuenta con documento de energía, permanecen en `null`.

4. **Capa Features / UI (`src/features/facturas/components/DetalleFacturaPeriodo.vue`):**
   - Componente presentacional y de interacción para la inspección minuciosa de un período de facturación.
   - Determina mediante computada `esFacturaMayoristaMem` si el período corresponde a un Gran Usuario en el MEM (`factura.proveedorEnergia === 'CAMMESA'` o presencia de campos mayoristas no nulos).
   - Renderiza condicionalmente el desglose completo del MEM o la vista simplificada de distribuidora tradicional, garantizando accesibilidad (WCAG 2.1 AA) y claridad semántica sin saltos bruscos de diseño.

---

## 3. Casos de Uso & DTOs

### 3.1. Contrato de Campos Regulatorios del MEM

| Campo DTO                    | Tipo TS          | Validación Zod                        | Significado Electrotécnico / Regulatorio                      |
| :--------------------------- | :--------------- | :------------------------------------ | :------------------------------------------------------------ |
| `potenciaAdquiridaMemKw`     | `number \| null` | `z.number().nullable().default(null)` | Potencia adquirida en el MEM en kW (MW x 1000).               |
| `importePotenciaMemArs`      | `number \| null` | `z.number().nullable().default(null)` | Cargos de potencia fija y reserva en el MEM.                  |
| `importeAdicionalesMemArs`   | `number \| null` | `z.number().nullable().default(null)` | Servicios auxiliares, sobrecostos y reserva fría.             |
| `importeTransporteMemArs`    | `number \| null` | `z.number().nullable().default(null)` | Peaje de Extra Alta Tensión en el SADI.                       |
| `importeOtrosCargosMemArs`   | `number \| null` | `z.number().nullable().default(null)` | Comercialización, administración y MATER (Res. 281).          |
| `importeNetoArs`             | `number \| null` | `z.number().nullable().default(null)` | Subtotal neto gravado de abastecimiento mayorista.            |
| `importeImpuestosArs`        | `number \| null` | `z.number().nullable().default(null)` | Carga tributaria total (IVA 27%, IVA perc., Ley 24.065 FNEE). |
| `valorEnergiaIntegralArsKwh` | `number \| null` | `z.number().nullable().default(null)` | Tarifa integral de abastecimiento eléctrico ($/kWh neto).     |

### 3.2. Balanceo Contable y Desglose Visual

En `DetalleFacturaPeriodo.vue`, la sección "Importes" para facturas MEM exhibirá:

- **Cargo por potencia distribuidora (EDELAP):** `formatearMonedaARS(factura.importePotenciaArs)` (cuando aplique peaje de distribución)
- **Cargo por energía spot MEM:** `formatearMonedaARS(factura.importeEnergiaArs)`
- **Cargo por potencia MEM:** `formatearMonedaARS(factura.importePotenciaMemArs)`
- **Cargos adicionales MEM:** `formatearMonedaARS(factura.importeAdicionalesMemArs)`
- **Transporte SADI:** `formatearMonedaARS(factura.importeTransporteMemArs)`
- **Otros cargos MEM (MATER/Adm):** `formatearMonedaARS(factura.importeOtrosCargosMemArs)`
- **Subtotal neto:** `formatearMonedaARS(factura.importeNetoArs)`
- **Impuestos y tasas (IVA, FNEE):** `formatearMonedaARS(factura.importeImpuestosArs)`
- **Total período (con impuestos):** `formatearMonedaARS(factura.importeTotalArs)`

Y en el bloque de tarifas unitarias:

- **Tarifa spot monómica:** `valorEnergiaArsKwhPromedio` ($/kWh)
- **Tarifa integral mayorista:** `valorEnergiaIntegralArsKwh` ($/kWh)

---

## 4. Matriz de Pruebas (RED Suite)

| ID     | Archivo de Prueba                               | Escenario de Verificación                                                                                 |
| :----- | :---------------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| **T1** | `tests/unit/facturasSchemas.test.ts`            | Parsea exitosamente documento con los 8 campos MEM poblados.                                              |
| **T2** | `tests/unit/facturasSchemas.test.ts`            | Asigna `null` por defecto a los 8 campos MEM si el backend no los incluye.                                |
| **T3** | `tests/unit/dominio/agruparFacturas.test.ts`    | Mapea los 8 campos MEM desde el documento `tipoDato === 'energia'` al `FacturaPeriodoDTO`.                |
| **T4** | `tests/unit/dominio/agruparFacturas.test.ts`    | Asigna `null` a los 8 campos MEM si el período solo tiene documento de potencia.                          |
| **T5** | `tests/component/DetalleFacturaPeriodo.spec.ts` | Renderiza el desglose completo mayorista (potencia MEM, adicionales, transporte, MATER, impuestos, neto). |
| **T6** | `tests/component/DetalleFacturaPeriodo.spec.ts` | Muestra tanto el valor medio monómico ($/kWh) como la tarifa integral mayorista ($/kWh).                  |
| **T7** | `tests/component/DetalleFacturaPeriodo.spec.ts` | Mantiene la visualización compacta tradicional cuando no existen cargos MEM discriminados.                |

---

## 5. Desglose de Commits Atómicos Planificados

1. `feat(core): incorporar campos del MEM en schemas, tipos y agruparFacturas`
   - Actualización de `FacturaDistribuidoraDocumentoSchema` en `src/core/schemas/facturas.ts`.
   - Extensión de `FacturaDistribuidoraDocumentoDTO` y `FacturaPeriodoDTO` en `src/core/types/facturas.ts`.
   - Lógica de agregación en `src/core/dominio/agruparFacturas.ts`.
   - Tests T1-T4 en `tests/unit/facturasSchemas.test.ts` y `tests/unit/dominio/agruparFacturas.test.ts`.

2. `feat(facturas): desglosar conceptos mayoristas MEM y tarifas en DetalleFacturaPeriodo`
   - Computadas y template adaptativo en `src/features/facturas/components/DetalleFacturaPeriodo.vue`.
   - Tests T5-T7 en `tests/component/DetalleFacturaPeriodo.spec.ts`.

---

## 6. Criterios del Gauntlet

- **Lint:** `npm run lint` (0 warnings, 0 errores).
- **Tipado estático:** `npm run type-check` (`vue-tsc --noEmit` sin errores).
- **Formato:** `npm run format:check` (Prettier 100% conforme).
- **Arquitectura:** `node test_architecture.mjs` (Límites FSD y reglas de imports sin transgresiones).
- **Cobertura y Tests Unitarios:** `npm run test:coverage` (100% tests pasando, cobertura global >= 85%).
- **Compilación de Producción:** `npm run build` (Vite build exitoso).
