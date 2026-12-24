# SPEC: Navegación temporal (◀ ▶ "Ahora") en el gráfico de potencia

**Estado:** terminada

> **Documento:** `specs/done/navegacion-temporal-telemetria.md`
> **Estado al escribirla:** `aprobado` (bloque traspasado desde el padre `datamaq/specs/done/navegacion-temporal-telemetria.md` (repo padre),
> decisiones D1–D5 aprobadas el 2026-09-23 en `datamaq/decisions/2026-09-23_navegacion-temporal-telemetria.md`) (repo padre)
> **Fecha:** 2026-09-24
> **Módulos:**
>
> - `src/core/services/telemetry.ts`, `src/core/types/telemetria.ts`
> - `src/features/telemetria/dominio/navegacionTemporal.ts` (nuevo)
> - `src/features/telemetria/stores/telemetria.ts`
> - `src/features/telemetria/composables/useTelemetriaNodo.ts`, `useDeviceDataLoader.ts`, `useTelemetryDashboard.ts`
> - `src/features/telemetria/components/PowerChart.vue`, `NavegacionVentanaTemporal.vue` (nuevo)
> - `src/features/telemetria/views/DashboardView.vue`

---

## 1. Objetivo y Contexto (escrita por el padre)

**Objetivo:** permitir desplazar la ventana del gráfico de potencia al período anterior o siguiente
y volver a "Ahora", distinguiendo visualmente el modo en vivo del modo histórico.

**Alcance:**

- `telemetry.ts`: parámetro `hasta?: Date` (ISO UTC) en `listarInstantaneas` y en
  `listarResumenHistoricoNodo`.
- Estado de la ventana: `hasta: Date | null` (`null` = en vivo) junto al ancho actual `rangoPotencia`
  (`DashboardView.vue:35`), aplicado tanto al dispositivo como al nodo (`useTelemetriaNodo`).
- `PowerChart.vue`: controles ◀ ▶ separados visualmente del selector de rango; "Ahora" visible solo
  en modo histórico; indicador "● En vivo" / "⏸ Histórico"; ▶ deshabilitado en el presente; ◀
  deshabilitado cuando `hasta - hours <= datos_desde` (el valor que manda el backend; no recalcular
  la retención en el frontend).
- Leer `datos_desde` del header `X-Datos-Desde` en los dos servicios: axios lo entrega en minúsculas
  (`response.headers['x-datos-desde']`). Validarlo como fecha ISO; si falta (nodo sin medidores),
  tratarlo como "sin corte" y no deshabilitar ◀ por retención. Los esquemas Zod del body **no**
  cambian.
- Modo histórico: pausar el polling de `useTelemetriaNodo`, el fallback de `useFallbackPolling` y la
  incorporación de lecturas del WebSocket a la ventana (`podarPorVentana` en el store `telemetria.ts`).
- Cambiar el ancho del rango estando en modo histórico: conservar `hasta` (recomendado) o volver a
  "Ahora". Lo decide la sesión hija y lo documenta.
- Interacción con el zoom por selección (`useBrushZoom`): resetear el zoom al desplazar la ventana,
  igual que ya se hace al cambiar de rango.

**Fuera de alcance:** la mejora de resolución temporal (granularidad 24 h/7 d) y la unificación de
etiquetas "Semana"/"7d"/"7 días".

**Contrato del backend (en producción):** `hasta` es un query param ISO 8601 UTC en los dos
endpoints (`?hours=8&hasta=2026-09-10T08:00:00Z`); la ventana es `[hasta - hours, hasta]`. Ventana
entera antes del corte: lista vacía con 200. `datos_desde` viaja en el header `X-Datos-Desde`
(ISO UTC con `Z`), expuesto por CORS; en el nodo sin medidores frontera se omite.

---

## 2. Dominio & Puertos

### 2.1. Modelo

- **Ventana temporal** = (**ancho** `horas`, **posición** `hasta: Date | null`). `hasta === null`
  significa **modo en vivo** (ventana móvil anclada a "ahora"); cualquier `Date` es **modo
  histórico** (ventana fija `[hasta - horas, hasta]`).
- **Corte de retención** `datosDesde: Date | null`: lo informa el backend por respuesta
  (`X-Datos-Desde`). `null` = "sin corte conocido" (header ausente o inválido) → nunca bloquea ◀.
  `retencion_dias` (`core/schemas/plan.ts`) **no** se usa.

### 2.2. Funciones puras nuevas — `features/telemetria/dominio/navegacionTemporal.ts`

| Función                                              | Contrato                                                                                                                                                                                                                       |
| :--------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `desplazarVentana(hasta, horas, direccion, ahoraMs)` | Paso = un ancho completo (D2). Base = `hasta ?? ahora`. `'anterior'` → `base - horas`; `'siguiente'` → `base + horas`. Si el resultado es `>= ahora`, devuelve `null` (volver a vivo: nunca se pide una ventana en el futuro). |
| `puedeRetroceder(hasta, horas, datosDesde, ahoraMs)` | `true` si `datosDesde === null`; si no, `inicio > datosDesde` con `inicio = (hasta ?? ahora) - horas`. Es exactamente la negación de `hasta - hours <= datos_desde` (D3).                                                      |
| `puedeAvanzar(hasta)`                                | `hasta !== null` (▶ deshabilitado en el presente, D5).                                                                                                                                                                         |
| `formatearRangoVentana(hasta, horas)`                | Texto `d/m HH:mm – d/m HH:mm` (`toLocaleDateString('es-AR')`, 24 h: mismo formato que las etiquetas del eje X, que no rellenan el mes) para el título de la tarjeta en modo histórico.                                         |

### 2.3. Puerto HTTP — `core/services/telemetry.ts`

- Tipo nuevo en `core/types/telemetria.ts`: `VentanaHistorica<T> = { items: T[]; datosDesde: Date | null }`.
- `listarVentanaInstantaneas(deviceId, limit?, hours?, hasta?)` → `VentanaHistorica<LecturaInstantanea>`.
  `listarInstantaneas(deviceId, limit?, hours?)` se conserva (histograma) y delega en ella devolviendo
  solo `items`.
- `listarResumenHistoricoNodo(plantaId, nodoId, hours?, hasta?)` → `VentanaHistorica<NodoResumenHistoricoItem>`
  (único consumidor: `useTelemetriaNodo`).
- `hasta` se serializa como ISO UTC **sin milisegundos** (`2026-09-10T08:00:00Z`, mismo formato que
  el ejemplo del contrato). Sin `hasta`, el param no se envía (comportamiento idéntico al actual).
- `datosDesde` se lee de `response.headers['x-datos-desde']`; si no es un string ISO parseable →
  `null` (resiliencia del cliente, sin romper la carga).

---

## 3. Casos de Uso & DTOs

### CU-1 Retroceder (◀)

1. `PowerChart` → `NavegacionVentanaTemporal` emite `desplazarVentana('anterior')` (solo si `puedeRetroceder`).
2. `DashboardView` calcula `hastaPotencia = desplazarVentana(...)` y recarga el dispositivo con
   `telemetria.cargarInstantaneas(id, rango, false, hasta)`. El nodo recarga por su `watch` sobre `hasta`.
3. `PowerChart` resetea el zoom (`watch` sobre `hasta`) y ancla el eje X en `[hasta - horas, hasta]`
   aunque haya pocos datos o ninguno.

### CU-2 Avanzar (▶) y CU-3 Ahora

- ▶ = `desplazarVentana('siguiente')`; si llega al presente vuelve a vivo (`null`).
- "Ahora" (visible solo en histórico) fija `hastaPotencia = null` y recarga.

### CU-4 Cambiar el ancho en modo histórico — **decisión de esta sesión: conservar `hasta`**

- Se mantiene el extremo derecho y cambia el ancho (`[hasta - nuevoAncho, hasta]`). Motivo: el usuario
  que está mirando "el martes a las 14:00" quiere acercar/alejar alrededor de ese momento, no que el
  gráfico salte al presente (principio de menor sorpresa / control del usuario, Nielsen #3). "Ahora"
  sigue disponible para volver.

### CU-5 Modo histórico pausa las entradas en vivo (D5)

- Store `telemetria`: `hastaActiva: Date | null`, `datosDesdeInstantaneas: Date | null`, getter
  `modoHistorico`. `aplicarMensajeEnVivo` **sigue actualizando `ultima`** (la tarjeta de última
  lectura es "ahora" por definición) pero **no** fusiona la lectura en `instantaneas` si `hastaActiva !== null`.
- Cache de instantáneas: la clave incluye `hasta` (`${id}:${horas}:${hasta ISO | 'vivo'}`) y guarda `datosDesde`.
- `podarPorVentana` se ancla en `hasta` en modo histórico.
- `useTelemetryDashboard`: el fallback HTTP no dispara si `telemetria.hastaActiva !== null`.
- `useDeviceDataLoader.cargarHistorico` pasa `telemetria.hastaActiva` → cambiar de dispositivo en
  histórico conserva el período (comparar el mismo turno entre equipos).
- `useTelemetriaNodo(planta, nodo, horas, hasta)`: recarga al cambiar `hasta`; el tick de polling en
  histórico refresca **solo el resumen** (tarjeta de última lectura), no la serie. Expone `datosDesde`.
  Token de secuencia para que una respuesta tardía (◀ ◀ rápido) no pise a la más nueva.

### CU-6 Indicadores y textos

- `NavegacionVentanaTemporal` (en la barra inferior de `PowerChart`, a la izquierda; el selector de
  ancho queda a la derecha): indicador `data-test="indicador-modo"` "● En vivo" / "⏸ Histórico"
  (`role="status"`), ◀ `data-test="btn-periodo-anterior"`, ▶ `data-test="btn-periodo-siguiente"`
  (con `aria-label` y `disabled` nativo), "Ahora" `data-test="btn-volver-ahora"` solo en histórico.
  ◀ deshabilitado por retención lleva `title` "No hay datos anteriores (límite de retención)".
- El badge de la leyenda `badge-en-vivo` (tramo final por WebSocket) no se muestra en histórico.
- Título de la tarjeta en histórico: `Potencia activa (23/9 06:00 – 23/9 14:00)`.

### DTOs

- Body de los dos endpoints: **sin cambios** (`LecturaInstantaneaSchema`, `NodoResumenHistoricoItemSchema`).
- Props nuevas de `PowerChart`: `hasta?: Date | null`, `datosDesde?: Date | null`.
  Emits nuevos: `desplazarVentana(direccion: 'anterior' | 'siguiente')`, `volverAhora()`.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                                           | Caso                                                                                                                                                                                                                              |
| :-- | :---------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | `tests/unit/dominio/navegacionTemporal.test.ts`                   | `desplazarVentana` desde vivo retrocede un ancho; desde histórico avanza un ancho; avanzar hasta `>= ahora` devuelve `null`.                                                                                                      |
| T2  | idem                                                              | `puedeRetroceder`: `true` sin corte; `false` cuando `inicio == datosDesde` y cuando `inicio < datosDesde`; `true` si `inicio > datosDesde`; en vivo usa `ahora`. `puedeAvanzar`.                                                  |
| T3  | idem                                                              | `formatearRangoVentana` produce `d/m HH:mm – d/m HH:mm`.                                                                                                                                                                          |
| T4  | `tests/unit/telemetry.test.ts`                                    | `listarVentanaInstantaneas` envía `hasta` ISO sin ms y lee `x-datos-desde` como `Date`; sin `hasta` no envía el param; header ausente o inválido → `datosDesde: null`.                                                            |
| T5  | idem                                                              | `listarResumenHistoricoNodo` envía `hasta`, devuelve `{ items, datosDesde }` ordenados.                                                                                                                                           |
| T6  | `tests/unit/telemetriaStore.test.ts`                              | `cargarInstantaneas(..., hasta)` pasa `hasta`, fija `hastaActiva` y `datosDesdeInstantaneas`; la cache distingue vivo de histórico.                                                                                               |
| T7  | idem                                                              | En histórico, `aplicarMensajeEnVivo` actualiza `ultima` pero **no** agrega a `instantaneas`.                                                                                                                                      |
| T8  | `tests/unit/useTelemetriaNodo.test.ts`                            | Cambiar `hasta` recarga con `hasta`; expone `datosDesde`; en histórico el polling no vuelve a pedir el histórico (sí el resumen).                                                                                                 |
| T9  | `tests/unit/useTelemetryDashboard.test.ts` / `useFallbackPolling` | En histórico el fallback no dispara la recarga.                                                                                                                                                                                   |
| T10 | `tests/component/NavegacionVentanaTemporal.spec.ts`               | Vivo: "● En vivo", ▶ deshabilitado, sin "Ahora". Histórico: "⏸ Histórico", ▶ habilitado, "Ahora" visible y emite `volverAhora`. ◀ deshabilitado exactamente en el borde de `datosDesde`; habilitado sin corte. Emite `desplazar`. |
| T11 | `tests/component/PowerChart.spec.ts`                              | Reenvía `desplazarVentana`/`volverAhora`; cambiar `hasta` resetea el zoom; en histórico no muestra `badge-en-vivo`.                                                                                                               |
| T12 | `tests/component/DashboardView.spec.ts`                           | ◀ en modo dispositivo llama `cargarInstantaneas(id, rango, false, Date)`; "Ahora" recarga con `null`; cambiar rango en histórico conserva `hasta`; el título muestra el rango de fechas.                                          |

---

## 5. Criterios del Gauntlet

- `npm run gauntlet` en verde: ESLint, `vue-tsc`, `prettier --check .`, `test_architecture.mjs`
  (el componente nuevo vive en `features/telemetria`, sin importar otras features), Vitest con
  cobertura ≥ 85 % en las cuatro métricas, `vite build`.
- Sin relajar ni borrar tests existentes: los que cambian lo hacen por el cambio de contrato del
  servicio (retorno `VentanaHistorica`) y se documenta en el commit.
- Verificación cruzada (la hace el padre): `grep -rn "x-datos-desde" src` encuentra la lectura del
  header en el servicio; `grep -rn "retencion_dias" src/features` no encuentra usos para ◀; el param
  enviado se llama `hasta`.
