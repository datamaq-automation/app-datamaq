# Tensión compuesta en nodos MT (V_RS / V_ST / V_TR)

**Estado:** terminada

> Supersede la parte MT de `mt_voltage_visualization.md`. Esa spec documentaba la premisa vieja de
> "nodo MT virtual" y no la regla canónica del backend; este documento es la fuente de verdad vigente.

## 1. Objetivo y contexto

Los nodos de media tensión (MT) reportan la tensión **fase-neutro** en
`agregado_por_fase.fase_*.voltage_V` (≈ 7.6–7.8 kV) aunque el dato nominalmente útil para el
operador es la tensión **compuesta** `V_RS`, `V_ST`, `V_TR` (≈ 13.2 kV). Hoy la tabla del nodo
agregado (`NodoTelemetriaAgregada`) muestra esos 7.8 kV como si fueran la tensión de fase,
produciendo una lectura errónea en la UI.

El backend (`datamaq-telemetry`) ya entrega la respuesta canónica:

- `ResumenNodoUnifilarDTO.magnitud_tension_canonica`: `enum["LINEA","FASE"] | null` (opcional, nullable).
- `AgregadoPorFaseDTO.tension_linea_rs_V / tension_linea_st_V / tension_linea_tr_V`: `number|null`
  (opcionales, **no** requeridas).
- `LecturaInstantaneaDTO` **no** expone esos campos (el dispositivo mide fase-neutro; el gauge de
  dispositivo no cambia de comportamiento).

**Regla única (SSOT):** si `magnitud_tension_canonica === 'LINEA'`, la UI muestra compuestas contra
`tension_nominal_V`; si es `'FASE'` o está ausente, muestra fase-neutro contra
`tension_nominal_fase_V`. **Prohibido** derivar la regla de `nivel_tension` (solo se conserva como
fallback del badge cuando el campo nuevo está ausente).

## 2. Dominio & puertos

Nuevo módulo `src/features/telemetria/dominio/tensionCanonica.ts` (funciones puras, sin deps):

```ts
export type MagnitudTension = 'LINEA' | 'FASE'

export const ETIQUETAS_LINEA = ['R-S', 'S-T', 'T-R'] as const // secuencia directa

export function esMagnitudLinea(m: MagnitudTension | null | undefined): boolean
export function etiquetasTension(m: MagnitudTension | null | undefined): string[]
export function resolverNominalAplicable(
  m: MagnitudTension | null | undefined,
  tensionNominalV: number | null | undefined,
  tensionNominalFaseV: number | null | undefined,
): number | null
```

`resolverNominalAplicable` devuelve `tensionNominalV` si LINEA, `tensionNominalFaseV` en caso
contrario, o `null`.

## 3. Casos de uso & DTOs

- **CU-1 (nodo agregado):** `NodoTelemetriaAgregada` con `magnitud_tension_canonica='LINEA'` renderiza
  la tabla de fases con etiquetas `R-S / S-T / T-R` y la columna Tensión con `tension_linea_*`.
- **CU-2 (nodo de 1 dispositivo):** `PhaseReadingsTable` (vía `LatestReadingCard` →
  `DispositivoLatestReading`) con `resumenNodo.magnitud_tension_canonica='LINEA'` relabela filas y
  oculta la fila N.
- **CU-3 (gauge dispositivo, no regresión):** `VoltageGaugesCard` sigue en fase-neutro; solo cambia el
  call-site de `useVoltageScaling`.

Cambios de contrato en `src/core/schemas/plantaUnifilar.ts`:

```ts
AgregadoPorFaseSchema = { fase_r, fase_s, fase_t,
  tension_linea_rs_V: numeroNullable.optional(),
  tension_linea_st_V: numeroNullable.optional(),
  tension_linea_tr_V: numeroNullable.optional(),
}
NodoResumenSchema = { ...,
  magnitud_tension_canonica: z.enum(['LINEA', 'FASE']).nullable().optional(),
}
```

## 4. Matriz de pruebas (RED)

- RED-1..4: `plantaUnifilarSchema` acepta los campos nuevos; `magnitud_tension_canonica` valida enum.
- RED-5..7: `calcularRangoVoltaje(nominalAplicable)` y `useVoltageScaling(source)` (BT 220, MT 13200, fallback).
- RED-8/9: `tensionCanonica` (`esMagnitudLinea`, `resolverNominalAplicable`, `etiquetasTension`).
- RED-11..14: `NodoTelemetriaAgregada` en LINEA (etiquetas R-S/S-T/T-R, tensiones compuestas, badge MT).
- RED-15/16: `PhaseReadingsTable` en LINEA (filas relabeladas, N oculta, compuestas).
- RED-17: `LatestReadingCard` propaga `resumenNodo` al path de 1 dispositivo.
- RED-18: `VoltageGaugesCard` sin regresión (fase-neutro).

## 5. Criterios del Gauntlet

`npm run gauntlet` (lint + type-check + format:check + architecture + coverage + build) en verde,
cobertura global ≥85%, `tensionCanonica.ts` 100%. Prohibido `skip`, `@ts-ignore`, relajar aserciones.

## Anexo: decisiones y deuda

- **Blondel fuera de alcance:** P/Q/FP por fase en LINEA no es medible con 2 vatímetros; se mantiene
  la lectura por fase posicional.
- **`clasificarTension` absoluto BT:** el gauge de dispositivo clasifica por banda BT fija (todo MT
  marcaría `peligro`); no se toca en esta iteración.
- **`clasificarTensionNominal` descartado:** no tiene consumidor tras esta iteración.
- **Deuda de reactividad:** `useVoltageScaling` captura valores en setup; los nodos que cambian de
  resumen por polling requieren pasar un `MaybeRefOrGetter` (nuevo contrato) para ser reactivos.
