# SPEC: Ventana temporal del gráfico de potencia en la URL

**Estado:** terminada

> **Documento:** `specs/done/ventana-temporal-en-url.md`
> **Estado al escribirla:** `aprobado` (2026-09-24, pedido del dueño: "armá la planificación y luego implementalo")
> **Fecha:** 2026-09-24
> **Módulos:**
>
> - `src/features/telemetria/dominio/ventanaUrl.ts` (nuevo)
> - `src/features/telemetria/composables/useVentanaTemporalUrl.ts` (nuevo)
> - `src/features/telemetria/views/DashboardView.vue`

---

## 1. Objetivo y Contexto

**Objetivo:** persistir la ventana temporal del gráfico de potencia (ancho y posición) en la URL de
la SPA, para que un enlace abra exactamente esa vista (deep linking), que recargar la página no la
pierda y que un enlace de consultoría ("tu tablero el martes a las 14 h, 8 h") sea compartible.

**Certezas (verificadas 2026-09-24):**

- La selección de dispositivo y nodo ya vive en la URL (`?dispositivo=`, `?nodo=`) y se escribe con
  `router.replace` (`composables/useSeleccionTelemetria.ts`). Este cambio sigue el mismo patrón.
- La ventana es **ancho** (`rangoPotencia`, 1 / 8 / 24 / 168 h, botones en `PowerChart.vue:898-943`)
  más **posición** (`hastaPotencia`, `null` = en vivo), dos `ref` locales de `DashboardView.vue:41-44`.
  Hoy recargar la página vuelve a "en vivo, 24 h".
- El nodo recarga solo por `watch` sobre esas refs (`useTelemetriaNodo`); el dispositivo recarga
  explícitamente (`recargarPotenciaDispositivo`), y su primera carga (`useDeviceDataLoader.cargarHistorico`)
  toma `telemetria.ventanaHorasActiva` / `telemetria.hastaActiva` del store, no las refs del Dashboard.
- La API ya acepta `hours` y `hasta` (ISO UTC sin milisegundos, `serializarHasta` en
  `core/services/telemetry.ts:58`): el cambio es **solo de frontend**.

**Fuera de alcance:** rango de energía (`30d`/`12m`) y del histograma; zoom por selección.

---

## 2. Dominio & Puertos

### 2.1. Formato de la URL

| Parámetro | Valores                                                                                                   | Omitido significa  |
| :-------- | :-------------------------------------------------------------------------------------------------------- | :----------------- |
| `periodo` | `1h`, `8h`, `24h`, `7d` (↔ 1, 8, 24, 168 h)                                                               | 24 h (por defecto) |
| `conta`   | ISO 8601 UTC sin milisegundos, ej. `2026-09-20T14:00:00Z`: instante final (extremo derecho) de la ventana | en vivo            |

Los valores por defecto (24 h, en vivo) **no** se escriben: la URL de siempre no cambia. Los nombres
`periodo` y `conta` los fijó el dueño (2026-09-24); en la API el mismo concepto se llama `hours` y
`hasta`.

### 2.2. Funciones puras — `features/telemetria/dominio/ventanaUrl.ts`

| Función                              | Contrato                                                                                                                                                                                                                                            |
| :----------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `leerVentanaDeQuery(query, ahoraMs)` | `{ horas, hasta, invalida }`. `periodo` desconocido → 24 h; `conta` no parseable o `>= ahora` → `null` (en vivo). `invalida = true` si algún parámetro presente se descartó (hay que normalizar la URL). Un array en la query cuenta como inválido. |
| `ventanaAQuery(horas, hasta)`        | `{ periodo?: string; conta?: string }` sin los valores por defecto; `horas` fuera de la tabla → sin `periodo`.                                                                                                                                      |

### 2.3. Composable — `composables/useVentanaTemporalUrl.ts`

`useVentanaTemporalUrl({ alCambiarDesdeUrl })` → `{ rangoPotencia: Ref<number>, hastaPotencia: Ref<Date | null> }`.

- Inicializa las refs desde la URL; si `invalida`, normaliza la URL con `replace` (sacando las claves
  descartadas y conservando el resto de la query).
- **Refs → URL:** `watch` de las dos refs → `router.replace` con la query fusionada (sin tocar
  `dispositivo`, `nodo`, etc.) solo si difiere de la actual.
- **URL → refs:** `watch` de `route.query.periodo` / `route.query.conta` (Atrás del navegador, enlace
  pegado, edición a mano): si la ventana leída difiere de las refs, actualiza las refs y llama a
  `alCambiarDesdeUrl()`.
- Siempre `replace`, nunca `push` (mismo criterio que la selección): ◀ ▶ no llenan el historial. Se
  acepta que Atrás no deshaga cada paso de la navegación temporal.

---

## 3. Casos de Uso & DTOs

- **CU-1 Enlace a un período:** abrir `/?dispositivo=d1&periodo=8h&conta=2026-09-20T14:00:00Z` muestra
  el modo histórico de ese período. `DashboardView` copia la ventana inicial al store
  (`telemetria.ventanaHorasActiva`, `telemetria.hastaActiva`) antes de la primera carga del
  dispositivo, para que `cargarHistorico` pida esa ventana y no 24 h en vivo.
- **CU-2 Navegar:** ◀ ▶, "Ahora" y el cambio de rango actualizan la URL (los handlers actuales no
  cambian: siguen recargando el dispositivo ellos mismos).
- **CU-3 Cambio externo de la URL:** las refs se actualizan; el nodo recarga por su `watch` y el
  dispositivo por `alCambiarDesdeUrl` → `recargarPotenciaDispositivo()`.
- **CU-4 URL inválida o `conta` en el futuro:** vuelve a los valores por defecto sin error y limpia la URL.
- **CU-5 Cambiar de dispositivo o nodo:** la ventana se conserva (ya es el comportamiento actual) y la
  query mantiene `periodo`/`conta`.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                    | Caso                                                                                                                                         |
| :-- | :----------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | `tests/unit/dominio/ventanaUrl.test.ts`    | `periodo=8h` + `conta` pasada → 8 h y esa fecha, `invalida: false`.                                                                          |
| T2  | idem                                       | Sin parámetros → 24 h, en vivo, `invalida: false`.                                                                                           |
| T3  | idem                                       | `periodo=3h`, `conta=abc`, `conta` futura o valores en array → defaults e `invalida: true`.                                                  |
| T4  | idem                                       | `ventanaAQuery(24, null)` → `{}`; `(168, fecha)` → `{ periodo: '7d', conta: ISO sin ms }`; `(0.25, null)` → `{}`.                            |
| T5  | `tests/unit/useVentanaTemporalUrl.test.ts` | Inicializa desde la URL; una URL inválida se normaliza con `replace` conservando `dispositivo`.                                              |
| T6  | idem                                       | Cambiar las refs escribe `periodo`/`conta` con `replace` y conserva `nodo`; volver a 24 h en vivo los quita.                                 |
| T7  | idem                                       | Un cambio externo de la query actualiza las refs y llama `alCambiarDesdeUrl` una vez; uno propio no la llama.                                |
| T8  | `tests/component/DashboardView.spec.ts`    | Con `?periodo=8h&conta=…` el `PowerChart` recibe 8 h y esa `conta`; ◀ recarga el dispositivo con la ventana anterior y la escribe en la URL. |

---

## 5. Criterios del Gauntlet

`npm run gauntlet` en verde (incluida la regla FSD: el composable y el dominio viven en
`features/telemetria`); ningún test existente relajado; solo los módulos listados.
