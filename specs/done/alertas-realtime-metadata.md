# SPEC: Integración de Alertas en Tiempo Real (WebSocket) y Metadatos Físicos

**Estado:** terminada

> **Documento:** `specs/done/alertas-realtime-metadata.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/core/schemas/alerta.ts`
> - `src/core/types/alerta.ts`
> - `src/core/services/telemetry.ts`
> - `src/features/telemetria/stores/alertas.ts`
> - `src/features/telemetria/composables/useTelemetryDashboard.ts`
> - `src/features/telemetria/components/AlertsPanel.vue`
> - `tests/unit/schemas.test.ts`
> - `tests/unit/alertas.test.ts`
> - `tests/unit/useTelemetryDashboard.test.ts`
> - `tests/component/AlertsPanel.spec.ts`

---

## 1. Requisitos Funcionales

1. **Esquema de Alertas Enriquecido con Campos de Ingeniería:**
   - Soporte para: `fase`, `valor_medido`, `valor_umbral`, `unidad`, `categoria`, `duracion_segundos`, `observaciones`.
2. **Ingesta de Alertas en Tiempo Real por WebSocket:**
   - En `useTelemetryDashboard.ts`, escuchar mensajes con subtópico `alertas` (`m/wifi/{mac}/alertas` o `datamaq/.../alertas`).
   - Parsear con `AlertaSchema` e invocar `alertasStore.aplicarAlertaEnVivo(alerta)`.
3. **Resolución con Notas Técnicas:**
   - `resolverAlerta(id, observaciones)` y `alertasStore.resolver(id, observaciones)` envían `{ observaciones }` al backend.
4. **Visualización en `AlertsPanel.vue`:**
   - Si la alerta tiene `valor_medido` y `valor_umbral`, mostrar telemetría del disparo.
   - Si la alerta resuelta tiene `duracion_segundos` y/o `observaciones`, mostrarlos en la fila de auditoría.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/unit/schemas.test.ts`: Valida parsing de alerta con `categoria`, `duracion_segundos` y `observaciones`.
2. `tests/unit/alertas.test.ts`: Valida acción `aplicarAlertaEnVivo` (inserta nueva alerta o actualiza existente) y `resolver` con observaciones.
3. `tests/unit/useTelemetryDashboard.test.ts`: Valida que los mensajes WS con subtópico `alertas` se despachen a `alertasStore.aplicarAlertaEnVivo`.
4. `tests/component/AlertsPanel.spec.ts`: Valida renderizado de telemetría física (`valor_medido`/`valor_umbral`), duración y observaciones.
