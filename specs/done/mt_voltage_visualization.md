# Spec: Visualización dinámica de tensión (BT/MT) en gauges

**Estado:** terminada · reemplazada en parte (media tensión) por `specs/done/tensiones-compuestas-mt.md`.

> **Estado al escribirla:** aprobada · **Fecha:** 2026-09-22 · **Dueño:** Frontend (app-datamaq)  
> **Decisiones aplicables:** `decisions/2026-09-22_mt_voltage_scaling.md` (repo padre)  
> **Repos afectados:** `datamaq-telemetry` (completado), `app-datamaq` (en curso)

---

## Contexto cruzado (certezas verificadas)

**Qué hizo el backend (commits `8599156`..`d167b01`, 2026-09-22):**

- Agregó tres campos a `LecturaInstantaneaDTO` y `ResumenNodoUnifilarDTO`:
  - `nivel_tension: Literal["BT", "MT"]` (según IEC 60038, umbral 1000V)
  - `tension_nominal_V: float | None` (nominal línea-línea, V_LL)
  - `tension_nominal_fase_V: float | None` (nominal fase-neutro, V_LN)
- Los valores salen de `data/organizaciones.yml` → `Dispositivo.tension_nominal_v`
- **Corrección de premisa:** La MT de este producto es **virtual** (medidor siempre en BT,
  escalado por relación de transformación). La MT **real** está en `ResumenNodoUnifilarDTO`
  (agregado del nodo), no en `LecturaInstantaneaDTO` (lectura del dispositivo).

**Componentes afectados (verificados por grep):**

- `src/features/telemetria/components/VoltageGaugesCard.vue:28-30` — escala hardcodeada MIN_V=180, MAX_V=260, NOMINAL_V=220
- `src/features/telemetria/components/PhaseReadingsTable.vue:64,82,101` — usa `formatearTension(r?.voltage_V ?? null)`, sin contexto de nominal
- `src/features/telemetria/components/DispositivoLatestReading.vue:117-171` — pasa `instantanea` a `PhaseReadingsTable`
- `src/features/telemetria/dominio/calidadEnergia.ts` — función `clasificarTension()` que hoy asume BT
- `src/shared/utils/format.ts` — función `formatearTension()` que no tiene lógica de escalado

**Ya hecho por el padre:** Decision, documentación de implementación, cambios en backend.

---

## Dudas / decisiones pendientes

- ¿El `NodoTelemetriaAgregada.vue` (donde vive la MT real del resumen) necesita componente propio de gauge, o reutilizar `VoltageGaugesCard`? → **Decisión:** Reutilizar con prop `mode: 'dispositivo' | 'nodo'` para diferenciar (lecturas de dispositivo vs. agregados)
- ¿Qué rangos de escala usar para MT en el gauge? → **Decisión:** ±10% alrededor de nominal (ej. si nominal=13800V, rango=12420–15180V)
- ¿Mantener compatibilidad con dispositivos sin los campos nuevos? → **Decisión:** Sí, fallback a nominal=220V para dispositivos legacy

---

## Repo: `app-datamaq`

**Traspasada a hija:** sí · **Bloque cerrado:** no

### 1. Objetivo y Contexto

**Objetivo:**  
Visualizar correctamente la tensión de fase en gauges y tablas, escalando dinámicamente según el nivel de tensión (`nivel_tension`) y la tensión nominal de la instalación (`tension_nominal_fase_V`), en lugar de asumir siempre BT (220V).

**Alcance:**

- ✅ Actualizar schema Zod para recibir campos nuevos de backend
- ✅ Modificar `VoltageGaugesCard.vue` para usar `tension_nominal_fase_V` en lugar de 220V hardcodeado
- ✅ Asegurar que `PhaseReadingsTable.vue` es agnóstico del nivel (usa valores directos)
- ✅ Crear lógica reutilizable de escalado dinámico (`composable` o función)
- ✅ Tests unitarios y de integración en suite TDD
- ✅ Verificación QA manual con datos BT y MT reales

**Fuera de alcance:**

- ❌ Cambios en `NodoTelemetriaAgregada.vue` (se hace en otra iteración, depende de este bloque)
- ❌ Soporte para AT (Alta Tensión ≥69kV) — no hay instalaciones AT hoy
- ❌ Cambios en otros componentes de charts o históricos (quedan para futuros refinamientos)

**Certezas verificadas en este repo:**

- `VoltageGaugesCard.vue:28-30` → `const MIN_V = 180; const MAX_V = 260; const NOMINAL_V = 220` (hardcodeado)
- `VoltageGaugesCard.vue:36-41` → función `voltajeAAngulo()` escala valores contra rango fijo 180–260V
- `PhaseReadingsTable.vue:63-64` → `tension: formatearTension(r?.voltage_V ?? null)` (solo formatea, no escala)
- `DispositivoLatestReading.vue:117-171` → pasa `instantanea` y `fasesConTi` a componentes hijos
- `src/core/schemas/telemetria.ts:70` → `LecturaInstantaneaSchema` NO tiene los campos nuevos (hay que agregarlos)
- Sin callers de `NOMINAL_V`, `MIN_V`, `MAX_V` fuera de `VoltageGaugesCard.vue` → seguro cambiarlos

**Ya hecho por el padre:** Decisión, Backend implementó y expone los campos, documentación lista.

---

### 2. Dominio & Puertos

**Puertos de entrada:**

- **`LecturaInstantanea` (DTO del backend)**
  - Entrada: `GET /dispositivos/{id}/lectura-instantanea` (MQTT → base de datos)
  - Campos nuevos: `nivel_tension`, `tension_nominal_V`, `tension_nominal_fase_V` (todos opcionales)
  - Contrato: OpenAPI expuesto en `API_EXPOSE_DOCS=true` + Tailscale (verificado en decision anterior)

**Puertos de salida:**

- **`VoltageGaugesCard.vue`**: muestra tres gauges (R, S, T) con aguja centrada en nominal, arcos coloreados por clasificación ENRE
- **`PhaseReadingsTable.vue`**: tabla de 6 filas (R, S, T, N) con voltaje, corriente, potencias (agnóstica del nivel)

**Lógica de escalado (nuevo dominio):**

```typescript
// Nuevo composable o función utilitaria
interface RangoVoltaje {
  minimo: number
  maximo: number
  nominal: number
  tolerancia_pct: number // ±10% típicamente
}

function calcularRangoVoltaje(
  nivel_tension: 'BT' | 'MT' | null,
  tension_nominal_fase_V: number | null,
): RangoVoltaje {
  const nominal = tension_nominal_fase_V ?? 220
  const tolerancia = nominal * 0.1 // ±10%

  return {
    nominal,
    minimo: nominal - tolerancia,
    maximo: nominal + tolerancia,
    tolerancia_pct: 10,
  }
}
```

**Flujo:**

1. Backend envía `lectura` con `nivel_tension`, `tension_nominal_fase_V`
2. Frontend recibe y parsea con Zod
3. `VoltageGaugesCard` calcula rango dinámico
4. Gauge se centra en nominal, arcos y escala se ajustan
5. `PhaseReadingsTable` muestra valores sin transformación (el usuario ve V reales)

---

### 3. Casos de Uso & DTOs

**CU-1: Visualizar lectura de dispositivo BT (380V trifásica)**

```
Entrada: dispositivo_id="dev_hogar"
Backend responde:
{
  "fase_r": { "voltage_V": 220, ... },
  "fase_s": { "voltage_V": 219, ... },
  "fase_t": { "voltage_V": 221, ... },
  "nivel_tension": "BT",
  "tension_nominal_V": 380,
  "tension_nominal_fase_V": 220
}

Frontend:
- VoltageGaugesCard: calcula rango 198–242V (±10% de 220V)
- Gauge R muestra aguja en 220V (posición central)
- PhaseReadingsTable: muestra 220V, 219V, 221V en columna "Tensión"
```

**CU-2: Visualizar lectura de dispositivo MT (13.8kV, medidor en BT secundario)**

```
Entrada: dispositivo_id="dev_beta_mt"
Backend responde:
{
  "fase_r": { "voltage_V": 131, ... },      # secundario del TP
  "fase_s": { "voltage_V": 130, ... },
  "fase_t": { "voltage_V": 131, ... },
  "nivel_tension": "BT",                     # siempre BT en dispositivo
  "tension_nominal_V": 13800,                # nominal de línea-línea
  "tension_nominal_fase_V": 7967             # nominal de fase-neutro (13800/√3)
}

Frontend:
- VoltageGaugesCard: calcula rango 7170–8764V (±10% de 7967V)
- Gauge R muestra aguja en ~7967V (131V × 60.8 factor de escala del TP)
- PhaseReadingsTable: muestra 7967V nominal (o 131V secundario según UX)
```

**CU-3: Visualizar agregado de nodo en Unifilar (MT real, ResumenNodoUnifilarDTO)**

```
Entrada: GET /nodo/unifilar/{nodo_id}
Backend responde (ResumenNodoUnifilarDTO):
{
  "agregado_por_fase": [
    { "voltage_V": 7950, "current_A": 250, ... },
    { "voltage_V": 7960, "current_A": 248, ... },
    { "voltage_V": 7940, "current_A": 249, ... }
  ],
  "nivel_tension": "MT",
  "tension_nominal_V": 13800,
  "tension_nominal_fase_V": 7967
}

Frontend:
- Componente de Unifilar: usa los mismos composables de escalado
- Muestra tensión en rango 7170–8764V (MT real, no simulada en BT)
```

**DTO nuevo en `src/core/schemas/telemetria.ts`:**

```typescript
export const LecturaInstantaneaSchema = z.object({
  // ... campos existentes ...

  // ✨ NUEVOS CAMPOS (opcionales para retrocompatibilidad)
  nivel_tension: z.enum(['BT', 'MT']).nullable().optional(),
  tension_nominal_V: z.number().nullable().optional(),
  tension_nominal_fase_V: z.number().nullable().optional(),
})
```

---

### 4. Matriz de Pruebas (RED Suite)

| ID        | Caso de Uso                          | Entrada                                             | Salida Esperada                                                             | Estado |
| --------- | ------------------------------------ | --------------------------------------------------- | --------------------------------------------------------------------------- | ------ |
| **RED-1** | BT 380V trifásica, con nominal       | `nivel_tension="BT"`, `tension_nominal_fase_V=220`  | Gauge rango 198–242V, aguja en nominal                                      | 🔴     |
| **RED-2** | BT legacy, sin campos nuevos         | `nivel_tension=null`, `tension_nominal_fase_V=null` | Fallback a 220V, gauge rango 180–260V (compat)                              | 🔴     |
| **RED-3** | MT 13.8kV, medidor BT                | `nivel_tension="BT"`, `tension_nominal_fase_V=7967` | Gauge rango 7170–8764V, arcos por clasificación ENRE                        | 🔴     |
| **RED-4** | MT en resumen nodo                   | `ResumenNodoUnifilarDTO.nivel_tension="MT"`         | Resumen muestra MT con rango dinámico                                       | 🔴     |
| **RED-5** | Tensión fuera de rango (overvoltage) | `tension_nominal_fase_V=220`, `voltage_V=260`       | Gauge muestra color "sobretensión", aguja al máximo                         | 🔴     |
| **RED-6** | Desbalance 3Φ con nominal dinámico   | Tres fases con 5% desbalance, nominal=220           | Badge "Desbalance >2%", VUR calculado correctamente                         | 🔴     |
| **RED-7** | PhaseReadingsTable agnóstica         | Cualquier nivel/nominal                             | Tabla muestra voltajes sin transformación, usa formato `formatearTension()` | 🔴     |
| **RED-8** | Schema Zod parsea campos nuevos      | JSON del backend con/sin campos                     | Zod acepta e interpola nullables, no tumba lectura                          | 🔴     |

---

### 5. Criterios del Gauntlet

**Prerequisitos:**

- [ ] Backend ya expone `nivel_tension`, `tension_nominal_V`, `tension_nominal_fase_V` en endpoints (verificado: sí, commits 8599156..d167b01)
- [ ] Equipo con datos reales BT (hogar/industria) y datos MT (planta-beta/nodo escalado) disponibles en dev/staging

**Unit Tests (cobertura ≥95% en nuevas funciones):**

- [ ] `calcularRangoVoltaje()` con BT 220V → retorna {min:198, max:242, nominal:220}
- [ ] `calcularRangoVoltaje()` con MT 7967V → retorna {min:7170, max:8764, nominal:7967}
- [ ] `calcularRangoVoltaje()` con null nominal → fallback a 220V (legacy)
- [ ] `voltajeAAngulo()` usa rango dinámico (no hardcodeado 180–260)

**Integration Tests:**

- [ ] `VoltageGaugesCard.vue` con props `instantanea.tension_nominal_fase_V=7967` → renderiza gauge MT
- [ ] `PhaseReadingsTable.vue` agnóstica → misma tabla para BT y MT
- [ ] Zod schema parsea `LecturaInstantanea` con/sin campos nuevos sin error

**QA Manual (Verificación con UI real):**

- [ ] **Dispositivo BT Hogar**: conectar, ver lectura, gauge debe estar centrado en 220V ✅
- [ ] **Dispositivo MT (Planta Beta)**: conectar, ver lectura con `tension_nominal_fase_V≈7967`, gauge debe estar centrado en ~8000V ✅
- [ ] **Resumen Unifilar (nodo con MT real)**: abrir nodo, verificar MT con rango correcto ✅
- [ ] **Desbalance 3Φ**: con MT, VUR sigue siendo correcto ✅
- [ ] **Sobretensión/Subtensión**: inducir condición (manual o mock), verificar clasificación ENRE ✅

**Cobertura de archivos:**

- `src/core/schemas/telemetria.ts` ≥95% (nuevos campos)
- `src/features/telemetria/components/VoltageGaugesCard.vue` ≥90%
- `src/features/telemetria/dominio/` (si hay nueva lógica) ≥95%
- `src/shared/utils/format.ts` ≥85% (si se toca formateo)

**Lint & Prettier:**

- [ ] `npm run gauntlet` en verde (incluye `prettier --check .`)
- [ ] Tests pasan: `npm run test` (con cobertura)
- [ ] Tipos: `tsc --noEmit` sin errores

**PRE-PUSH (`scripts/pre-push.sh` si existe):**

- [ ] Gauntlet completo (tests + lint + coverage)
- [ ] Verificación cruzada: `openapi.json` vía SSH VPS refleja los 3 campos nuevos

---

## Verificación cruzada final (la hace el padre al cierre)

- [ ] Backend expone `nivel_tension`, `tension_nominal_V`, `tension_nominal_fase_V` en ambos DTOs
- [ ] Frontend consume en Zod (schema) y utiliza en componentes (VoltageGaugesCard, PhaseReadingsTable)
- [ ] Pruebas QA validaron BT y MT con datos reales
- [ ] Gauntlet en verde en ambos repos
- [ ] Documentación de cambios actualizada en spec.md (esta), decision.md ya existe
- [ ] No hay breaking changes en API (campos son opcionales, fallback a BT)
