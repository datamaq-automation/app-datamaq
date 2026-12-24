# SPEC: Inclusión de Criterio Normativo de Distorsión Armónica (THD) e Informe Backend

**Estado:** terminada

> **Documento:** `specs/done/criterio-distorsion-armonica.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/content/criteriosNormativos.ts`
> - `src/features/telemetria/components/NormativeCriteriaModal.vue`
> - Contrato de THD y visualización por fase: `specs/thd-visualizacion-calidad-energia.md` (la delegación al backend vive en la spec del padre, `../../specs/thd-visualizacion-calidad-energia.md`, sección "Repo: `datamaq-telemetry`")
> - `tests/unit/criteriosNormativos.test.ts`
> - `tests/component/NormativeCriteriaModal.spec.ts`

---

## 1. Requisitos Funcionales

1. **Catálogo de Criterios Normativos (`criteriosNormativos.ts`):**
   - Incorporar la Ficha N° 5: `distorsion-armonica`.
   - Título: `Distorsión Armónica Total (THD)`.
   - Norma: `IEEE 519-2022 / IEC 61000-2-4`.
   - Límite Badge: `THD(V) \le 5.0%`.
   - Color: `danger` o `warning`.
   - Detallar:
     - Límite de distorsión de tensión $THD_V \le 5.0\%$.
     - Riesgo de resonancia paralelo en bancos de capacitores.
     - Suma de armónicos triplens ($3^\circ, 9^\circ$) en conductor neutro.
     - Desclasificación térmica de transformadores y motores.
2. **Modal `NormativeCriteriaModal.vue`:**
   - Soporta y renderiza las 5 fichas normativas dinámicamente.
3. **Delegación Backend (ya no es un doc separado; vive en la spec del padre `specs/thd-visualizacion-calidad-energia.md`, bloque `datamaq-telemetry`):**
   - Especificar contrato de payload MQTT/HTTP para variables $THD_V$ y $THD_I$ por fase.
   - Definir motor de reglas para `categoria: "DISTORSION_ARMONICA"`.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/unit/criteriosNormativos.test.ts`:
   - Valida que `CRITERIOS_NORMATIVOS` contiene 5 fichas, incluyendo `distorsion-armonica`.
   - Valida que la ficha `distorsion-armonica` contiene puntos de detalle con límites IEEE 519.
2. `tests/component/NormativeCriteriaModal.spec.ts`:
   - Valida que el modal renderiza la sección de Distorsión Armónica y la referencia a IEEE 519.
