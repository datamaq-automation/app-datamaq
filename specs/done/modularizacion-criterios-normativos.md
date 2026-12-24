# SPEC: Modularización de Criterios Normativos en Archivo de Contenido Tipado

**Estado:** terminada

> **Documento:** `specs/done/modularizacion-criterios-normativos.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/content/criteriosNormativos.ts`
> - `src/features/telemetria/components/NormativeCriteriaModal.vue`
> - `tests/unit/criteriosNormativos.test.ts`
> - `tests/component/NormativeCriteriaModal.spec.ts`

---

## 1. Requisitos Funcionales

1. **Archivo de Contenido Tipado (`criteriosNormativos.ts`):**
   - Define interfaz `CriterioNormativo` con tipado estricto.
   - Exporta constante `CRITERIOS_NORMATIVOS: readonly CriterioNormativo[]` conteniendo las 4 fichas normativas:
     - Factor de Potencia (ENRE, $\ge 0.95$).
     - Tensión de Suministro (ENRE, $220\,\text{V} \pm 10\%$, límites normal, advertencia y crítico).
     - Desbalance de Fases (NEMA MG-1 / IEC 61000, $\le 2.0\%$).
     - Código de Conductores (IRAM 2183, fases $R, S, T$ y $N$).
2. **Componente Genérico `NormativeCriteriaModal.vue`:**
   - Renderiza dinámicamente la lista de `CRITERIOS_NORMATIVOS` mediante `v-for`.
   - Soporta clases cromáticas dinámicas (`primary`, `success`, `warning`, `info`, `neutral`).
   - Renderiza listas de puntos de detalle y badges de conductores si están presentes en la ficha.
   - Mantiene la accesibilidad completa WCAG 2.1 AA (`role="dialog"`, `aria-modal="true"`, tecla `Escape`, control de scroll).

---

## 2. Matriz de Pruebas (TDD)

1. `tests/unit/criteriosNormativos.test.ts`:
   - Valida que `CRITERIOS_NORMATIVOS` contiene los 4 criterios requeridos con sus identificadores únicos y datos completos.
2. `tests/component/NormativeCriteriaModal.spec.ts`:
   - Valida renderizado accesible, iteración dinámica de los criterios normativos, emisión de evento `cerrar` y enlace externo.
