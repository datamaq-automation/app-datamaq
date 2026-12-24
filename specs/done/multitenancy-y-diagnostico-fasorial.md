# SPEC: Multi-Tenancy por Organización y Diagnóstico Fasorial Trifásico

**Estado:** terminada

> **Documento:** `specs/done/multitenancy-y-diagnostico-fasorial.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/core/schemas/auth.ts`
> - `src/features/auth/stores/authStore.ts`
> - `src/App.vue`
> - `src/core/schemas/diagnosticoFasorial.ts`
> - `src/core/services/telemetry.ts`
> - `src/features/telemetria/stores/telemetria.ts`
> - `src/features/telemetria/components/DiagramaFasorial.vue`
> - `src/features/telemetria/views/DashboardView.vue`
> - `tests/unit/diagnosticoFasorial.schema.test.ts`
> - `tests/component/DiagramaFasorial.spec.ts`
> - `tests/component/App.spec.ts`

---

## 1. Requisitos Funcionales y de Arquitectura

### 1.1 Multi-Tenancy y Contexto de Organización

1. **Schema de Sesión (`MeResponseSchema`):**
   - Aceptar opcionalmente el claim `org` o `organization_id` (número o string) y `org_nombre` o `organizacion_nombre`.
   - Normalizar a `organization_id` y `organizacion_nombre`.
2. **Store de Autenticación (`useAuthStore`):**
   - Estado reactivo para `organizationId` y `organizacionNombre`.
   - Getter `contextoOrganizacion` que devuelve el nombre de la empresa (ej: "Planta Beta S.A.") o fallback al identificador si está presente.
3. **Indicador Visual en Cabecera (`App.vue`):**
   - Cuando el usuario tenga un contexto de organización activo, la barra superior debe renderizar un badge con `data-test="badge-organizacion"` mostrando el contexto empresarial.

---

### 1.2 Diagnóstico Fasorial y Rotación de Fases

1. **Contrato de API (`GET /api/v1/telemetria/fases-diagnostico/{device_id}`):**
   - Schema Zod `DiagnosticoFasorialSchema` con:
     - `dispositivo_id`: string
     - `secuencia_fases`: enum `'DIRECTA' | 'INVERSA' | 'INCOMPLETA'`
     - `rotacion_correcta`: boolean
     - `fases`: objeto con claves `R`, `S`, `T`, conteniendo `tension_v`, `corriente_a`, `potencia_activa_w`, `potencia_reactiva_var`, `factor_potencia`, `angulo_fasorial_grados` y `tc_invertido_180`.
     - `alertas_fasoriales`: array de strings.
2. **Servicio y Store de Telemetría:**
   - Método `obtenerDiagnosticoFasorial(deviceId: string)` en `telemetry.ts`.
   - Estado `diagnosticoFasorial` y acción `cargarDiagnosticoFasorial(deviceId)` en `telemetria.ts`.
3. **Componente Visual (`DiagramaFasorial.vue`):**
   - Rosa de fasores vectorial SVG (`viewBox="0 0 300 300"`):
     - Plano polar con retícula angular ($0^\circ, 90^\circ, 180^\circ, 270^\circ$ y guías trifásicas $120^\circ/240^\circ$).
     - Vectores de tensión y corriente con sus respectivos ángulos fasoriales y colores normalizados.
     - Indicador de secuencia de fases (`DIRECTA` en verde, `INVERSA` en rojo con advertencia).
     - Alertas de polaridad de TC invertido (`tc_invertido_180 === true`).
     - Tabla metrológica por fase: Voltaje, Corriente, Potencia, FP y Ángulo.
4. **Integración en `DashboardView.vue`:**
   - Incorporar la tarjeta de Diagnóstico Fasorial en la vista de monitoreo de dispositivo.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/unit/diagnosticoFasorial.schema.test.ts`:
   - Valida payloads completos de diagnóstico fasorial con secuencia DIRECTA e INVERSA.
   - Aplica valores default en `tc_invertido_180` y `alertas_fasoriales`.
   - Falla ante estructuras inválidas o tipos incorrectos.
2. `tests/unit/schemas.test.ts`:
   - Valida que `MeResponseSchema` extrae correctamente `org` como `organization_id` y `organizacion_nombre`.
3. `tests/component/DiagramaFasorial.spec.ts`:
   - Renderiza el diagrama SVG de rosa de fasores con los vectores R, S, T.
   - Muestra badge de secuencia directa cuando `rotacion_correcta: true`.
   - Muestra alerta crítica si `secuencia_fases: "INVERSA"`.
   - Muestra advertencia si `tc_invertido_180: true` en alguna fase.
4. `tests/component/App.spec.ts`:
   - Muestra el badge de organización `[data-test="badge-organizacion"]` cuando `organizacionNombre` o `organizationId` está definido en `authStore`.
