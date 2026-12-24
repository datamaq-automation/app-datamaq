# SPEC: Inmediatez de Telemetría en Vivo (WebSocket `inst`)

**Estado:** terminada

> **Documento:** `specs/done/inmediatez-telemetria-en-vivo.md`
> **Estado al escribirla:** `aprobado`
> **Módulos:**
>
> - `src/core/services/websocket.ts`
> - `src/features/telemetria/composables/useTelemetryDashboard.ts`

---

## 1. Objetivo y Contexto

El backend (`datamaq-telemetry`) ya emite, desde su Fase 1, el **`LecturaInstantaneaDTO` normalizado**
por el subtópico `inst` del WebSocket. Ese DTO es **idéntico** al contrato REST
`GET /api/v1/telemetria/latest/{id} → instantanea` y, por tanto, al schema `LecturaInstantaneaSchema`
(paridad verificada campo a campo: `fase_r/s/t`, totales `potencia_activa_total_W`/`potencia_reactiva_total_VAR`/
`potencia_aparente_total_VA`/`factor_potencia_total`, `analitica`, `registrado_en`, `dispositivo_id` UUID, `id: null`).

La SPA hoy normaliza el payload `inst` como si fuera MQTT crudo (`normalizarLecturaInstantanea`):

- descarta el payload raíz del firmware (`{"n":"R","v","i","p","q","t"}`) → sin inmediatez con ese formato;
- recalcula totales por suma y **descarta** `analitica`, totales canónicos y `registrado_en` del servidor;
- matchea el dispositivo por la MAC del topic (`extraerDeviceIdDeTopic`), frágil en producción.

**Alcance de Fase 2:** unificar la vía de parseo del `inst` con el schema canónico (fuente de verdad única,
la misma del REST), mantener el normalizador legacy solo como fallback, y agregar soporte del formato raíz
`root-n` al fallback.

**Fuera de alcance (fases siguientes):** indicador de edad de lectura (`registrado_en` ya lo habilita),
manejo de 403/expiración de token en el WS, subtópicos ≠ `inst`.

---

## 2. Dominio y Contratos

- `LecturaInstantaneaSchema` (`src/core/schemas/telemetria.ts`) es la **única fuente de verdad** del
  contrato de lectura instantánea. Sus enums (`EstadoFactorPotenciaSchema`, `EstadoTensionSchema`)
  degradan valores desconocidos a `SIN_DATOS` vía `.catch()`, sin tumbar el parseo.
- `MensajeWS = { topic, data: Record<string, unknown>, received_at }` (`src/core/schemas/websocket.ts`).
- `normalizarLecturaInstantanea` y `extraerFases` pasan a ser **solo fallback** para formatos crudos
  (arreglo `f` y raíz `root-n`) de backends anteriores u otros productores.

---

## 3. Casos de Uso

### CU-1: Parsear el payload `inst`

- Vía primaria: `LecturaInstantaneaSchema.safeParse(data)`.
  - Éxito → lectura tipada directa (incluye `analitica`, totales canónicos y `dispositivo_id` del DTO).
  - Fallo → fallback a `normalizarLecturaInstantanea(data, deviceIdDelTopic, receivedAt)`.
- Si el fallback no tiene `deviceIdDelTopic` (null) o no reconoce fases → resultado fallido (se descarta).

### CU-2: Aplicar lectura en vivo

- El `deviceId` se toma de `resultado.lectura.dispositivo_id` (UUID del DTO) como clave primaria;
  el topic queda solo como fallback del normalizador legacy.
- Match contra `dispositivoSeleccionado`: `!seleccionado || seleccionado.id === deviceId || seleccionado.device_uid === deviceId`.
- Si matchea → `telemetria.aplicarMensajeEnVivo(lectura)`.

---

## 4. Matriz de Pruebas (TDD)

### `tests/unit/parseoMensajeInst.test.ts`

| #   | Escenario                                         | Assert                                                                               |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1   | Payload DTO completo (shape REST) con `analitica` | `ok:true`; `fase_r.voltage_V`, totales canónicos y `analitica.estado_fp` conservados |
| 2   | DTO con estado de enums desconocido               | degrada a `SIN_DATOS`, sin excepción                                                 |
| 3   | Payload raíz `root-n` `{n:'R',v,i,p,q}`           | `ok:true` vía fallback; `fase_r` poblada; totales por suma; resto de fases `null`    |
| 4   | Payload legacy arreglo `f`                        | `ok:true` vía fallback (regresión del normalizador existente)                        |
| 5   | Payload incomprensible                            | `ok:false`, sin lanzar                                                               |

### `tests/unit/useTelemetryDashboard.test.ts`

| #   | Escenario                                                      | Assert                                                              |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------- |
| 6   | Mensaje `inst` con `dispositivo_id` UUID y topic no matcheable | `aplicarMensajeEnVivo` igual se ejecuta con el deviceId del payload |
| 7   | Parseo `inst` falla                                            | no actualiza `ultima` (se descarta sin excepción)                   |

---

## 5. Criterios del Gauntlet

`cd app-datamaq && ./scripts/pre-push.sh` debe finalizar con exit code 0:

1. `test_architecture.mjs`: 0 violaciones (capas FSD, sin `any`, sin supresiones, imports absolutos).
2. `vue-tsc --noEmit`: 0 errores.
3. ESLint: 0 errores / 0 warnings.
4. Prettier: formato limpio.
5. Vitest con cobertura ≥ 85 %; la suite existente (`websocket.test.ts`, `useTelemetryDashboard.test.ts`,
   `telemetriaStore.test.ts`) permanece verde sin modificar sus asserts.
