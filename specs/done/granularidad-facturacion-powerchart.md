# SPEC: Granularidad de PowerChart Alineada a Bloques de Facturación (`ventanaTelemetria.ts`)

**Estado:** terminada

> **Documento:** `specs/done/granularidad-facturacion-powerchart.md`  
> **Estado al escribirla:** `aprobado`  
> **Fecha:** 2026-09-24  
> **Decisión aplicable:** `../decisions/2026-09-24_granularidad-alineada-facturacion.md` (repo padre)  
> **Módulos:**
>
> - `src/features/telemetria/dominio/ventanaTelemetria.ts`
> - `tests/unit/dominio/ventanaTelemetria.test.ts`

---

## 1. Contexto y Objetivos

La distribuidora eléctrica mide y factura en bloques fijos de 15 minutos: 00-14, 15-29, 30-44,
45-59 de cada hora (anclados a esos cuatro cortes, no a offsets arbitrarios). `PowerChart` agrupa
sus lecturas con una granularidad que hoy no coincide con esos bloques para las vistas de 8h y 24h,
lo que puede hacer que un pico visible en el gráfico no corresponda a lo que realmente se factura.

Decisión (repo padre + confirmación en esta sesión):

| Ventana | Granularidad anterior | Granularidad nueva | Motivo                                                                  |
| ------- | --------------------- | ------------------ | ----------------------------------------------------------------------- |
| 1h      | 1 min                 | 5 min              | Detalle operativo (no de facturación)                                   |
| 8h      | 10 min                | 15 min             | Consistencia con facturación y con 24h; 32 puntos es más legible que 96 |
| 24h     | 30 min                | 15 min             | Alinear a los cortes reales de facturación                              |
| 168h    | 240 min (4h)          | sin cambios        | Fuera de alcance de la decisión                                         |

### Certeza verificada sobre alineación

El bucketing (`agruparTelemetriaPorBuckets`) ya alinea por `Math.floor(ts / bucketMs) * bucketMs`
sobre epoch Unix (UTC), no sobre offsets relativos al inicio de la ventana visible. Como el offset
horario de Argentina (UTC-3) es un número entero de horas, y 15 min divide exactamente una hora,
este floor por época ya cae exactamente en los cortes `:00/:15/:30/:45` tanto en UTC como en hora
local. **No se requiere lógica de alineación nueva**, solo corregir los valores de
`obtenerGranularidadMinutos`. Esto también permite descartar que el bug de picos 15:45/21:45
(memoria `bug_potencia_activa_picos.md`) sea un problema de alineación de buckets.

## 2. Dominio & Puertos

Sin cambios de tipos ni de contrato público más allá del valor de retorno de
`obtenerGranularidadMinutos`. No se toca `agruparTelemetriaPorBuckets` ni `diagnosticarAgrupacion`
(su lógica de floor ya es correcta); ambas heredan el nuevo valor de granularidad sin cambios de
código.

## 3. Casos de Uso & DTOs

- `obtenerGranularidadMinutos(ventanaHoras: number): number`
  - `ventanaHoras <= 1` → `5`
  - `ventanaHoras <= 8` → `15`
  - `ventanaHoras <= 24` → `15`
  - resto (168h) → `240`
- Densidad de puntos resultante: 1h→12 pts, 8h→32 pts, 24h→96 pts, 168h→42 pts (documentado en el
  comentario de la función).

No hay cambios en DTOs de backend ni en schemas Zod: el bucketing sigue siendo 100% client-side.

## 4. Matriz de Pruebas (RED Suite)

En `tests/unit/dominio/ventanaTelemetria.test.ts`:

1. `obtenerGranularidadMinutos`: `1→5`, `8→15`, `24→15`, `168→240`.
2. `agruparTelemetriaPorBuckets` (ventana 8h): fixture ajustado para que el bucket de 15 min siga
   demostrando 2 buckets con promedio (timestamps reubicados fuera del bucket de 15 min compartido).
3. Caso nuevo — alineación a cortes de facturación: lecturas en `11:14:59Z` y `11:15:01Z` con
   ventana `24` deben caer en buckets distintos (`...T11:00:00Z` y `...T11:15:00Z`).
4. `diagnosticarAgrupacion` (ventana 24h): `granularidadMin` esperado pasa de `30` a `15`;
   recalcular `buckets`/`cadenciaMedianaMin` esperados para el nuevo tamaño de bucket.

## 5. Criterios del Gauntlet

- `npx vitest run tests/unit/dominio/ventanaTelemetria.test.ts` en verde.
- `npm run gauntlet` completo (lint, type-check, format:check, test:architecture, test:coverage,
  build) antes de commitear.
- Sin cambios fuera de `ventanaTelemetria.ts` y su test: el flujo de nodo agregado
  (`useTelemetriaNodo`) no pasa por este módulo y queda fuera de alcance.
