# SPEC: Tabla de Fases con Potencias Activa y Reactiva (`LatestReadingCard` & `PhaseReadingsTable`)

**Estado:** terminada

> **Documento:** `specs/done/tabla-potencias-fases.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/shared/utils/format.ts`
> - `src/features/telemetria/components/PhaseReadingsTable.vue`
> - `src/features/telemetria/components/LatestReadingCard.vue`

---

## 1. Requisitos Funcionales

1. **Utilidad de Formato de Potencia Reactiva (`format.ts`):**
   - Función `formatearPotenciaReactiva(varVal: number | null): string`.
   - Si `varVal === null` retorna `'—'`.
   - Si `|varVal| >= 1_000_000` formatea en `MVAR` con 2 decimales.
   - Si `|varVal| >= 1_000` formatea en `kVAR` con 2 decimales.
   - En caso contrario formatea en `VAR` con 1 decimal.

2. **Reformulación de `LatestReadingCard.vue`:**
   - Eliminar el bloque superior `<dl>` de KPIs (potencia activa, factor de potencia y energía neta).
   - Mantener el contenedor `<section>` con borde y fondo difuminado, y título `<h2>Última lectura</h2>`.
   - Renderizar directamente `<PhaseReadingsTable>` debajo del título.

3. **Ampliación de `PhaseReadingsTable.vue`:**
   - Eliminar el subtítulo intermedio `<h3>Fases y Neutro (en vivo)</h3>`.
   - Estructura de tabla de 5 columnas:
     1. **Fase / Conductor** (`R`, `S`, `T`, `N`)
     2. **Tensión** (`V`)
     3. **Amperaje** (`A`) con badges de estado (`Sin TI`, `Standby`, `Est.`) — **superseded:**
        el badge `Est.` fue removido por `specs/done/tabla-factor-potencia-fases.md` (spec
        posterior); en el código actual (`PhaseReadingsTable.vue`) solo existen `Sin TI` y
        `Standby`.
     4. **Pot. Activa** (`W` / `kW` / `MW`)
     5. **Pot. Reactiva** (`VAR` / `kVAR` / `MVAR`)
   - Valores para Neutro (`N`): Tensión `—`, Amperaje estimado con badge `Est.` (superseded,
     ver arriba), Pot. Activa `—`, Pot. Reactiva `—`.
   - Valores para Fase sin TI (ej. fase R en instalación 2-TI "S,T"): Tensión presente, Amperaje `'—'` con badge `Sin TI`, Pot. Activa `'—'`, Pot. Reactiva `'—'`.
   - Data-attributes para pruebas:
     - `data-test="potencia-activa-{R|S|T|N}"`
     - `data-test="potencia-reactiva-{R|S|T|N}"`

---

## 2. Matriz de Pruebas (TDD)

1. `tests/unit/format.test.ts`:
   - `formatearPotenciaReactiva` maneja `null`, `VAR`, `kVAR` y `MVAR` (incluyendo valores negativos).
2. `tests/component/LatestReadingCard.spec.ts`:
   - Renderiza la tabla de 5 columnas con datos nulos (`—`).
   - Renderiza potencias activas y reactivas por fase con datos válidos (`fase_r`, `fase_s`, `fase_t`).
   - Muestra `'—'` en potencias activa y reactiva para el conductor Neutro (`N`).
   - Muestra `'—'` en potencias activa y reactiva para fases sin TI (ej. configuración 2-TI).
