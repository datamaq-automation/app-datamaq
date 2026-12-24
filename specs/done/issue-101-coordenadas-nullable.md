# Spec — #101: `coordenadas_layout` nullable en áreas

**Estado:** terminada

> **Issue:** datamaq-automation/datamaq#101
> **Rama:** `fix/issue-101-coordenadas-nullable` (desde `origin/develop`)
> **Estado al escribirla:** aprobada por el padre (datamaq-7c), 2026-10-31. Aprobada a posteriori: los commits de `src/` se hicieron antes del OK.

## 1. Objetivo y Contexto

`GET /api/v1/planta/areas` y `GET /api/v1/plantas/{id}/areas` (telemetry `main`) devuelven
`coordenadas_layout: null` cuando una zona no tiene coordenadas. El schema de app exige el objeto,
`parsearSeguro` lanza y `jerarquiaDispositivos.cargarJerarquia` (`Promise.all`) rechaza: la jerarquía
completa queda vacía por una sola zona.

Verificado (solo lectura):

- `src/core/schemas/plantaAreas.ts`: `AreaPlantaSchema.coordenadas_layout` era `CoordenadasLayoutSchema` (no nullable).
- `src/core/services/telemetry.ts:89`: `obtenerAreasPlanta` usa `parsearSeguro(PlantaAreasSchema, ...)`, todo-o-nada.
- `src/features/telemetria/stores/jerarquiaDispositivos.ts:61`: `Promise.all([obtenerAreasPlanta, obtenerNodosUnifilar])`.
- `src/features/unifilar/components/LayoutEspacialPanel.vue`: lista tarjetas por área y **no lee** `coordenadas_layout`; una zona sin coordenadas ya se muestra sin rotura de UI.
- Ninguna otra referencia a `coordenadas_layout` en `src/` fuera del schema.

## 2. Dominio & Puertos

Sin cambios de dominio. Contrato de entrada: `AreaPlanta.coordenadas_layout: CoordenadasLayout | null | undefined`.

## 3. Casos de uso & DTOs

- **CU1:** Una zona con `coordenadas_layout: null` (o ausente) es válida; conserva `null` y aparece en la lista.
- **CU2:** Una zona con coordenadas inválidas (`x_porcentaje: 'diez'`) sigue siendo rechazada (no es un null disfrazado).
- **CU3:** Una zona malformada no descarta las demás áreas de la planta (`parsearLista` por área en `obtenerAreasPlanta`).

## 4. Matriz de pruebas

| Caso          | Test                                           | Esperado                                             |
| ------------- | ---------------------------------------------- | ---------------------------------------------------- |
| CU1 null      | `tests/unit/plantaAreasSinCoordenadas.test.ts` | `success: true`                                      |
| CU1 jerarquía | mismo archivo                                  | 2 áreas, `coordenadas_layout` null preservado        |
| CU2 inválido  | mismo archivo                                  | `success: false`                                     |
| CU3 tolerante | `parsearAreasTolerante` (mismo archivo)        | descarta solo el área inválida, conserva las válidas |

## 5. Criterios del gauntlet

- `./scripts/pre-push.sh` verde (lint, tipos, formato, arquitectura, cobertura ≥85%, build).
- Commits atómicos: (1) test RED, (2) schema nullable, (3) test RED tolerante, (4) parseo tolerante por área.
- Fuera de alcance: backend (telemetry), dibujo de coordenadas en el plano (no existe hoy en el panel), E2E.
