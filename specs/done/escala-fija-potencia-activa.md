# SPEC: Escala vertical fija en el gráfico de potencia activa

**Estado:** terminada

> **Documento:** `specs/done/escala-fija-potencia-activa.md`
> **Estado al escribirla:** `aprobado` (2026-09-24; bloque traspasado desde el padre
> `datamaq/specs/escala-fija-potencia-activa.md` (repo padre); D1–D5 aprobadas el 2026-09-24 en
> `datamaq/decisions/2026-09-24_escala-fija-potencia-activa.md`) (repo padre)
> **Fecha:** 2026-09-24
> **Módulos:**
>
> - `src/core/services/telemetry.ts`, `src/core/types/telemetria.ts`
> - `src/shared/charts/escalas.ts`
> - `src/features/telemetria/stores/telemetria.ts`
> - `src/features/telemetria/composables/useTelemetriaNodo.ts`
> - `src/features/telemetria/components/PowerChart.vue`
> - `src/features/telemetria/views/DashboardView.vue`

---

## 1. Objetivo y Contexto (escrita por el padre)

**Objetivo:** que el eje Y de `PowerChart` quede fijo al navegar entre ventanas, cambiar de rango o
prender y apagar fases, y que un domingo y un miércoles se puedan comparar a simple vista.

**Alcance:**

- Leer `X-Potencia-Referencia-W` en `core/services/telemetry.ts` (junto a `leerDatosDesde`) para
  dispositivo y nodo; `null` si falta o no es un número válido.
- Guardarlo como `datosDesde`: store `telemetria.ts` (incluida la caché de ventanas) y
  `composables/useTelemetriaNodo.ts`.
- Nueva prop de `PowerChart` que se pasa desde `DashboardView.vue` (ramas nodo y dispositivo).
- `valorMaximo` (D4): `redondearMaximoLimpio(max(referencia, máximo visible del total))`, sin
  depender de las series encendidas. Sin referencia, se mantiene el comportamiento actual.

**Fuera de alcance:** gráficos de energía e histograma; línea de demanda contratada.

**Contrato del backend (pendiente de implementar en `datamaq-telemetry`):** header
`X-Potencia-Referencia-W` (W, número decimal) en `GET /api/v1/telemetria/instantaneous/{device_id}`
y en `GET /api/v1/plantas/{planta_id}/unifilar/nodos/{nodo_id}/resumen/historico`, expuesto por
CORS. Es el P99 de la potencia activa total en los últimos 30 días desde ahora (en el nodo, de la
serie sumada), independiente de `hours` y `hasta`. Se omite si no hay datos suficientes. El body no
cambia.

---

## 2. Dominio & Puertos

### 2.1. Modelo

- **Potencia de referencia** `potenciaReferenciaW: number | null`: la informa el backend en cada
  respuesta de histórico. `null` = sin referencia (header ausente, backend anterior, medidor nuevo o
  valor inválido) → **comportamiento actual**, sin regresión.
- La referencia **no** depende de la ventana (`hours`, `hasta`), pero se guarda por respuesta, igual
  que `datosDesde`, para no introducir otro endpoint ni otra caché.

### 2.2. Función pura nueva — `shared/charts/escalas.ts`

| Función                                                     | Contrato                                                                                                                                                                                           |
| :---------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `techoConReferencia(maximoVisible, referencia, baseMinima)` | `redondearMaximoLimpio(Math.max(maximoVisible, referencia ?? 0), baseMinima)`. Si `referencia` es `null`, `<= 0` o no finita, equivale a `redondearMaximoLimpio(maximoVisible, baseMinima)` (hoy). |

`redondearMaximoLimpio` **no** cambia de firma (lo usa también `ModalCalibrarMaquina.vue:96`).

### 2.3. Puerto HTTP — `core/services/telemetry.ts`

- `VentanaHistorica<T>` (`core/types/telemetria.ts:31`) suma `potenciaReferenciaW: number | null`.
- `leerPotenciaReferenciaW(headers)`: lee `headers['x-potencia-referencia-w']` (axios normaliza a
  minúsculas); `Number(valor)` finito y `> 0` → número; cualquier otra cosa → `null`.
- La completan `listarVentanaInstantaneas` y `listarResumenHistoricoNodo`. `listarInstantaneas`
  (histograma) sigue devolviendo solo `items`.

---

## 3. Casos de Uso & DTOs

### CU-1 Techo del eje con referencia (dispositivo)

1. `telemetria.cargarInstantaneas` guarda `potenciaReferenciaW` en el estado nuevo
   `potenciaReferenciaInstantaneas` y en la entrada de `cacheInstantaneas` (junto a `datosDesde`,
   así un acierto de caché la restaura).
2. `DashboardView` (rama dispositivo) pasa `:potencia-referencia-w="telemetria.potenciaReferenciaInstantaneas"`.
3. `PowerChart.valorMaximo` = `techoConReferencia(maxTotal, props.potenciaReferenciaW, 1000)`.

### CU-2 Techo del eje con referencia (nodo)

- `useTelemetriaNodo` expone `potenciaReferenciaW: Ref<number | null>`, con el mismo ciclo de vida
  que `datosDesde`: se asigna en `recargar`, vuelve a `null` sin nodo o si hay error.
- `DashboardView` (rama nodo) lo pasa a `PowerChart`.

### CU-3 Escala independiente de las series encendidas (D4)

- **Con referencia:** el máximo visible se calcula sobre `potencia_activa_total_W` **y** sobre las
  fases encendidas (una fase puede superar al total si otra exporta potencia; nunca se recorta). Al
  apagar una fase el techo no baja por debajo de la referencia, así que en la práctica no cambia.
- **Sin referencia:** se mantiene el cálculo actual (series encendidas, con el fallback al total si
  todas están apagadas). No se cambia lo que hoy ve un usuario con un backend anterior.

### CU-4 Ventana que supera la referencia

- Si alguna lectura visible supera la referencia, el techo es el redondeo de ese máximo, **solo en
  esa ventana**; la curva nunca se recorta.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                | Caso                                                                                                                         |
| :-- | :------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| T1  | `tests/unit/charts/escalas.test.ts`    | `techoConReferencia(500, 8000, 1000)` = `redondearMaximoLimpio(8000, 1000)`.                                                 |
| T2  | idem                                   | `techoConReferencia(9000, 8000, 1000)` = `redondearMaximoLimpio(9000, 1000)` (la ventana supera la referencia).              |
| T3  | idem                                   | `referencia` `null`, `0`, negativa o `NaN` → igual a `redondearMaximoLimpio(maximoVisible, 1000)`.                           |
| T4  | `tests/unit/telemetry.test.ts`         | Header `x-potencia-referencia-w: "8123.5"` → `potenciaReferenciaW === 8123.5`, en dispositivo y en nodo.                     |
| T5  | idem                                   | Header ausente, `"abc"`, `"0"` o `"-5"` → `null`; la carga no falla.                                                         |
| T6  | `tests/unit/telemetriaStore.test.ts`   | `cargarInstantaneas` guarda la referencia; un segundo llamado con la misma clave (caché) la restaura.                        |
| T7  | `tests/unit/useTelemetriaNodo.test.ts` | Expone la referencia; vuelve a `null` sin nodo y ante un error.                                                              |
| T8  | `tests/component/PowerChart.spec.ts`   | Con referencia 8000 W y lecturas de ~800 W, la marca superior del eje Y es la de `redondearMaximoLimpio(8000, 1000)`.        |
| T9  | idem                                   | Dos montajes con la misma referencia y lecturas de 800 W y 3000 W → **mismas** marcas del eje Y (el caso domingo/miércoles). |
| T10 | idem                                   | Con referencia, apagar una fase no cambia las marcas del eje Y.                                                              |
| T11 | idem                                   | Sin referencia → marcas idénticas a las actuales (regresión).                                                                |

Los tests existentes de `PowerChart` sin la prop nueva cubren T11 de forma implícita y **no** se
modifican.

---

## 5. Criterios del Gauntlet

- `npm run gauntlet` en verde: `test_architecture.mjs` (la función nueva va en `shared/`, que no
  importa `features/`), `vue-tsc`, ESLint, Prettier, Vitest (cobertura ≥ 85 %) y build.
- Ningún test existente relajado ni borrado.
- Ningún archivo de `src/` fuera de los módulos listados.
- Despliegue independiente del backend: sin el header, el comportamiento es idéntico al actual (T5,
  T11).
