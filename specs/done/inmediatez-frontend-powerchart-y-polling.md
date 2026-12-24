# Fase 4 — Inmediatez en Frontend: PowerChart en Vivo y Fallback Polling

**Estado:** terminada

> **Estado al escribirla:** Implementado (histórico) — spec original; el contrato vigente vive en docs/contratos-api.md.

## 1. Objetivo y Contexto

Resolver el desacople de telemetría en vivo en `app-datamaq`:

1. Cuando llegan lecturas por WebSocket (`inst`), los KPIs numéricos de `LatestReadingCard` y `VoltageGaugesCard` se actualizan, pero `PowerChart` permanece estático porque `telemetria.instantaneas` no incorpora la nueva lectura.
2. Si el canal WebSocket se interrumpe o se bloquea por proxy corporativo, la SPA queda congelada sin ningún sondeo de respaldo.

**Alcance:**

- Modificar `aplicarMensajeEnVivo` en `telemetriaStore` para anexar la nueva lectura a `instantaneas` en memoria sin duplicar marcas de tiempo, manteniendo orden cronológico.
- Agregar en `useTelemetryDashboard` un sondeo de respaldo (Fallback Polling) cada 30 segundos que solo se activa cuando `telemetria.estadoConexion !== 'conectado'`.
- Sin cambios en tipos de dominio de `datamaq-telemetry`.

## 2. Dominio & Puertos

Sin alteraciones en contratos de la API ni schemas Zod.

## 3. Casos de Uso & Estado

### 3.1 `telemetriaStore.aplicarMensajeEnVivo`

- Mantiene la actualización de `this.ultima`.
- Si `this.instantaneas` tiene elementos:
  - Verifica si `registrado_en` ya existe en `this.instantaneas`.
  - Si no existe, anexa la nueva `LecturaInstantanea` y mantiene la lista ordenada ascendentemente por `registrado_en`.

### 3.2 `useTelemetryDashboard`

- Define `FALLBACK_POLL_INTERVAL_MS = 30_000` en `constants.ts`.
- Establece un intervalo de sondeo que evalúa `telemetria.estadoConexion`. Si no es `'conectado'`, ejecuta `recargarTelemetria()`.
- Limpia el intervalo en `onUnmounted`.

## 4. Matriz de Pruebas (RED Suite)

### `tests/unit/telemetriaStore.test.ts`

- `aplicarMensajeEnVivo` anexa la nueva lectura a `instantaneas` cuando la lista ya tiene datos.
- `aplicarMensajeEnVivo` no duplica lecturas si llega la misma `registrado_en`.
- `aplicarMensajeEnVivo` preserva el orden cronológico ascendente de `instantaneas`.

### `tests/unit/useTelemetryDashboard.test.ts`

- Fallback polling invoca `recargarTelemetria` cuando el estado de conexión no es `'conectado'`.
- Fallback polling no hace llamadas REST cuando el estado es `'conectado'`.
- Intervalo se limpia al desmontar.

## 5. Criterios del Guantelete

- `test_architecture.mjs` en verde.
- `vue-tsc --noEmit` en verde.
- ESLint + Prettier limpios.
- Vitest cobertura $\ge 85\%$.
