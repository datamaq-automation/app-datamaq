# Fase 3 — Edad de lectura y manejo de autenticación del WebSocket

**Estado:** terminada

> **Estado al escribirla:** Implementado (histórico) — spec original; el contrato vigente vive en docs/contratos-api.md.

## 1. Objetivo y Contexto

Fase 3 del plan de inmediatez (spec backend `inmediatez-telemetria-en-vivo.md`). Cierra dos
pendientes del frontend:

1. **Indicador de edad de lectura:** mostrar hace cuánto se registró la última lectura y
   marcar visualmente cuando los datos quedan obsoletos (sin llegada de datos en vivo).
2. **Manejo del rechazo 403/4401 del WS:** cuando el backend rechaza el token de `/ws/live`
   (cierre con código `4401` tras `accept()`), redirigir a login en vez de reintentar
   infinitamente.

**Fuera de alcance:** renovación de token, cambios en la validación JWT del backend (ya
entregado en `datamaq-telemetry`, spec `ws-auth-rechazo.md`) y la fecha/hora absoluta de la
última lectura (spec `fecha-ultima-lectura.md`, ya aprobada).

## 2. Dominio & Puertos

Sin cambios en tipos de dominio. Se agregan dos utilidades puras en `shared/utils/format.ts`
y una constante de contrato en `shared/config/constants.ts`.

## 3. Casos de uso & DTOs

### 3.1 Edad de lectura

- `formatearEdadRelativa(iso: string | null, ahora: Date): string`
  - `iso` nulo o inválido → `"—"`.
  - diferencia negativa (reloj adelantado) → `"hace 0s"`.
  - escalas: `hace Xs` (<60 s), `hace Xm` (<60 min), `hace Xh` (<24 h), `hace Xd` (resto).
- `esObsoleto(iso: string | null, ahora: Date, umbralMs: number): boolean`
  - `iso` nulo/inválido o diferencia negativa → `false`.
  - `true` estricto cuando `ahora - fecha > umbralMs`.
- `LatestReadingCard` muestra un badge `edad-lectura` (texto relativo) y un badge
  `obsoleto` (advertencia) cuando la lectura supera `EDAD_LECTURA_OBSOLETA_MS` (30 s).
- El reloj interno (`now`) avanza cada `EDAD_LECTURA_TICK_MS` (1 s) para que la edad siga
  contando aunque no lleguen datos nuevos.

### 3.2 Rechazo de autenticación del WS

- `WebSocketClient.onclose` inspecciona `evento.code`.
- Si `evento.code === WS_CLOSE_TOKEN_INVALIDO` (`4401`): despachar `auth:unauthorized` y
  NO programar reconexión.
- Cualquier otro cierre mantiene el backoff de reconexión existente.

## 4. Matriz de Pruebas (RED Suite)

### `formatearEdadRelativa` / `esObsoleto` (unit)

- `null` e ISO inválido → `"—"` y `false`.
- 5 s → `"hace 5s"`; 90 s → `"hace 1m"`; 90 min → `"hace 1h"`; 48 h → `"hace 2d"`.
- diferencia negativa → `"hace 0s"` y `false`.
- `esObsoleto` `true` pasado el umbral (31 s) y `false` en el límite exacto (30 s).

### `LatestReadingCard` (component)

- lectura reciente (`ahora = registrado_en + 5 s`) → `edad-lectura` "hace 5s", sin badge obsoleto.
- lectura vieja (`ahora = registrado_en + 35 s`) → badge `obsoleto` presente.
- `instantanea` nula → `edad-lectura` "—" y sin badge obsoleto.

### `WebSocketClient` (unit)

- cierre con código `4401` → despacha `auth:unauthorized` y no reconecta.
- cierre con otro código (`1006`) → reconecta (regresión).

## 5. Criterios del Gauntlet

- `test_architecture.mjs` sin violaciones.
- `vue-tsc --noEmit` sin errores.
- ESLint + Prettier limpios.
- Vitest con cobertura ≥ 85 % (unit + component).
