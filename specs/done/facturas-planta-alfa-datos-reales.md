# SPEC: Gráficos de facturas con los datos reales de Planta Alfa (sin energía, con huecos)

**Estado:** terminada

> **Documento:** `specs/done/facturas-planta-alfa-datos-reales.md`
> **Estado al escribirla:** `aprobado` (2026-09-28, pedido del dueño: "Aprobar e implementar")
> **Fecha:** 2026-09-28
> **Última revisión de estado:** 2026-10-29 (ver sección 0; el contexto de la sección 1 es histórico)
> **Origen:** mensaje de la sesión `datamaq-telemetry` (2026-09-28) tras corregir los datos de Planta Alfa.
> **Módulos:**
>
> - `src/core/dominio/serieMensual.ts` (nuevo)
> - `src/features/facturas/components/MarcasSinFactura.vue` (nuevo, CU-5)
> - `src/features/facturas/components/GraficoEnergiaFactura.vue`
> - `src/features/facturas/components/GraficoPotenciaFactura.vue`
> - `src/core/schemas/facturas.ts` (solo docstring)
> - `src/core/dominio/agruparFacturas.ts` (solo docstring: mismo ejemplo "Planta Alfa: EDELAP + CAMMESA")
> - `tests/unit/dominio/agruparFacturas.test.ts` (solo identificadores del fixture)

---

## 0. Corrección de estado (2026-10-29)

Lo que sigue corrige el estado descrito el 2026-09-28 en la sección 1. Las decisiones del spec no cambian.

**Datos (`datamaq-telemetry/data/facturas_distribuidora.yml`, 24 documentos, sin cambios locales):**

- 12 documentos de **potencia**, EDELAP, períodos 2023-12 a 2024-11, **incluido 2024-02**.
- 12 documentos de **energía**, CAMMESA, `tipo_dato: "energia"`, períodos 2023-11 a 2024-10, con `energia_activa_total_kwh`.
- En los documentos EDELAP, `energia_registrada_*_kwh` es la energía que midió el medidor 241609298. **No es energía facturada.** Así lo dice el propio YAML (comentario de cabecera).
- Los commits de energía CAMMESA (`fd05806`, `1e0fab6`) y la última regeneración del archivo (`bac4994`) están en `origin/main` del repo de datos.

**Código (`origin/develop`):**

- Ya existen `src/core/dominio/serieMensual.ts`, `src/features/facturas/components/MarcasSinFactura.vue` y los tests de la matriz (T1–T12) en `tests/unit/dominio/serieMensual.test.ts` y `tests/component/GraficosFacturas.spec.ts`.
- El fixture de `tests/unit/dominio/agruparFacturas.test.ts` ya usa identificadores sintéticos (`planta-1`, `CAM-SINTETICA-1`). Eso cubre el alcance 3, excepto el docstring.

**Pendiente en ese momento (resuelto el 2026-12-23: el comentario se corrigió y el backend entrega
`energiaFacturadaKwh`):**

- El docstring de `src/core/schemas/facturas.ts:31-32` dice que "Planta Alfa en producción tiene solo documentos de potencia de EDELAP". Ya no es cierto. Corregirlo toca `src/`, así que va en una tarea aparte.
- Con los documentos de energía, el gráfico de energía de Planta Alfa dejará de mostrar "Sin factura de energía cargada" **solo si el backend mapea `energia_activa_total_kwh` a `energiaFacturadaKwh`**. Ese mapeo vive en `datamaq-telemetry` y no se verificó desde este repo. Hasta confirmarlo, el gráfico puede seguir vacío sin error.

## 1. Objetivo y Contexto

**Objetivo:** que la página de Facturas diga la verdad con los datos reales de Planta Alfa: sin barras falsas de
energía cuando no hay factura de energía, y con el mes faltante visible en el eje en vez de oculto.

**Contexto histórico (certezas verificadas 2026-09-28; superado por la sección 0):**

- El contrato de `GET /api/v1/sge/plantas/{plantaId}/facturas-distribuidora` **no cambió**. Cambiaron
  los datos de Planta Alfa: se quitó el par falso "2026-08" (EDELAP mal fechada + CAMMESA inventada). Ahora hay
  11 documentos, todos `tipoDato: "potencia"`, `proveedor: "EDELAP"`, períodos 2023-12, 2024-01 y
  2024-03…2024-11 (**falta 2024-02**), con `importeTotalArs` real. **Ningún documento de energía.**
- `GraficoEnergiaFactura.vue:24`: `tieneDatos = facturasOrdenadas.length > 0`. La altura usa
  `energiaFacturadaKwh ?? 0` y `calcularBarrasPorSlot(..., { minHeight: 2 })`
  (`shared/charts/escalas.ts:105`). Con Planta Alfa dibuja 11 barras de 2 px bajo el título "Energía
  facturada", que se leen como "consumo ≈ 0 kWh". **Un `null` (sin documento) se dibuja igual que un
  0**: es un error, porque "no sabemos" se muestra como si fuera "no se consumió".
- `marcasEquiespaciadas` y `calcularBarrasPorSlot` asignan un slot por elemento. Como el faltante no
  está en la lista, el eje de ambos gráficos pasa de 2024-01 a 2024-03 con la misma separación que entre
  meses consecutivos. Así se lee mal la tendencia.
- `GraficoPotenciaFactura.vue` ya trata `null` como "sin barra" (comentario línea 32). Tiene el mismo
  problema de hueco en el eje X.
- `TablaHistoricoFacturas.vue` muestra "—" en energía (correcto). `formatearMonedaARS`
  (`shared/utils/format.ts:60`) usa `toLocaleString('es-AR')`: 8 cifras → `$ 12.345.678,90`. Es
  correcto; no se toca.
- `core/schemas/facturas.ts:7-8` (docstring de `FacturaDistribuidoraDocumentoSchema`) dice que en
  producción Planta Alfa tiene EDELAP + CAMMESA en el mismo período. Ya no es así.
- `tests/unit/dominio/agruparFacturas.test.ts` usa `id: 'planta-alfa-2026-08-…'` y `plantaId: 'planta-alfa'`, con
  `0020-01988580` (Nº real de la EDELAP 2024-11) y `CAM-2026-08-00312` / 315810 kWh (inventados). Como
  caso de contrato es válido: dos documentos del mismo período pueden existir. Pero los identificadores
  lo presentan como si fuera Planta Alfa real. `facturasService.test.ts` y `facturasSchemas.test.ts` usan
  `CAM-2026-08-1`, que es claramente sintético, y no se tocan.

**Alcance:**

1. Energía: `tieneDatos` = hay al menos un período con `energiaFacturadaKwh !== null`. Si no hay
   ninguno, se muestra el estado vacío "Sin factura de energía cargada". Un período con `null` no
   dibuja barra, pero conserva su slot.
2. Ambos gráficos: la serie es **mensual y continua** entre el primer y el último período. El mes
   faltante tiene slot y etiqueta en el eje, sin barra.
3. Corregir el docstring del schema y neutralizar los identificadores del fixture de
   `agruparFacturas`.

**Fuera de alcance:**

- Tarjeta de costo estimado (`GET .../costo-estimado`). No se consume todavía. **Nota para su futura
  spec:** en Planta Alfa devuelve `valorEnergiaArsKwhPromedio: null` y `costoEnergiaArs: null`. "s/d" es el
  caso principal, no un caso borde.
- Filas de meses faltantes en la tabla. La tabla lista documentos, no una serie temporal.
- Que `calcularBarrasPorSlot` ubique `y` con la altura sin clamp (`y` = base − altura, pero `height` =
  máx(altura, minH)). Con altura 0, la barra se dibuja 2 px por debajo de la base. Es compartido con
  `EnergyChart` y `PowerHistogramChart`; va aparte.

---

## 2. Dominio & Puertos

`core/dominio/serieMensual.ts` (puro, sin Vue):

| Función                           | Contrato                                                                                                                                                                                                                                                                                                                           |
| :-------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `serieMensualContinua(elementos)` | Genérica sobre `T extends { periodo: string }` (`"YYYY-MM"`). Devuelve `{ periodo: string; dato: T \| null }[]`, en orden ascendente, con un elemento por mes desde el mínimo hasta el máximo, ambos inclusive. Los meses sin elemento traen `dato: null`. Lista vacía → `[]`. Cruza años (2023-12 → 2024-01). No muta la entrada. |

---

## 3. Casos de Uso & DTOs

Sin cambios de DTO ni de contrato.

- **CU-1 (Planta Alfa hoy):** 11 períodos de potencia, sin energía. El gráfico de energía muestra solo "Sin
  factura de energía cargada", sin barras. El texto dice qué falta: una factura, no un consumo.
  Principio: correspondencia entre el sistema y el mundo real (Nielsen #2). Un "0" dibujado afirma un
  consumo que nadie midió.
- **CU-2:** algunos períodos con energía y otros sin ella. Solo se dibujan barras donde hay
  `energiaFacturadaKwh` numérico (incluido `0`, que sí es un dato). El eje conserva todos los slots.
- **CU-3 (hueco):** 2024-01 y 2024-03 con dato, sin 2024-02. Ambos gráficos tienen 3 slots y el eje
  muestra `2024-02` sin barra. Principio: visibilidad del estado del sistema (Nielsen #1). La ausencia
  se ve en lugar de quedar escondida por un eje comprimido.
- **CU-4:** sin facturas. Estado vacío "Sin datos", como hoy.
- **CU-5 (ampliación 2026-09-28, pedido del dueño):** un slot sin el documento que ese gráfico
  representa muestra la marca `s/f` sobre la base, con el tooltip "Sin factura de energía cargada
  (AAAA-MM)" o "Sin factura de potencia cargada (AAAA-MM)", y no dibuja barras. En energía, eso pasa
  cuando `energiaFacturadaKwh === null`; en potencia, cuando no hay documento de potencia
  (`proveedorPotencia === null`). Antes, un período con solo energía dibujaba barras de potencia de
  1 px. Un slot vacío sin rótulo se lee como "0" (Nielsen #2); la marca dice qué falta: la factura,
  no la magnitud. Componente compartido: `features/facturas/components/MarcasSinFactura.vue`.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                    | Caso                                                                                                                                  |
| :-- | :----------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| T1  | `tests/unit/dominio/serieMensual.test.ts`  | `[]` → `[]`.                                                                                                                          |
| T2  | idem                                       | 2024-01, 2024-03 (desordenados) → 3 elementos: 2024-01 (dato), 2024-02 (`null`), 2024-03 (dato).                                      |
| T3  | idem                                       | Cruce de año 2023-12 → 2024-01: 2 elementos, sin meses espurios.                                                                      |
| T4  | idem                                       | Un solo período → 1 elemento con su dato.                                                                                             |
| T5  | `tests/component/GraficosFacturas.spec.ts` | Energía: todas las facturas con `energiaFacturadaKwh: null` → texto "Sin factura de energía cargada" y 0 `rect`.                      |
| T6  | idem                                       | Energía: una con 12500 kWh y otra `null` → 1 `rect`.                                                                                  |
| T7  | idem                                       | Energía: `energiaFacturadaKwh: 0` → 1 `rect` (el 0 es un dato).                                                                       |
| T8  | idem                                       | Energía: 2024-01 y 2024-03 → el eje contiene la etiqueta `2024-02`; 2 `rect`.                                                         |
| T9  | idem                                       | Potencia: 2024-01 y 2024-03 → el eje contiene `2024-02`; 6 `rect` (3 por período con dato), sin `NaN`.                                |
| T10 | idem (existentes)                          | "Sin datos" con `[]` y "una barra por factura" siguen pasando.                                                                        |
| T11 | idem                                       | Energía: 2024-01 y 2024-03 → 1 marca `s/f` con el tooltip "Sin factura de energía cargada (2024-02)".                                 |
| T12 | idem                                       | Potencia: un período con dato y otro solo de energía → 3 `rect` y 1 marca `s/f` con el tooltip "Sin factura de potencia cargada (…)". |

---

## 5. Criterios del Gauntlet

- `npm run gauntlet` en verde (pre-push). En el commit: T1–T12, `vue-tsc` y ESLint de los archivos
  tocados.
- `test_architecture.mjs`: `core/dominio/serieMensual.ts` no importa nada de `features/`.
- Ningún test existente se relaja ni se borra. En `agruparFacturas.test.ts` solo cambian `id`,
  `plantaId` y `numeroFactura` a valores sintéticos. Las aserciones de negocio no cambian.
