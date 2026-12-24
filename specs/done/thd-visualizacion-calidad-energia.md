# Spec: Visualización de THD por fase en el dashboard

**Estado:** terminada

> **Estado al escribirla:** `aprobado` (bloque traspasado por el padre `datamaq-2c`, 2026-10-09) · **Repo:** `app-datamaq`
> **Spec padre:** `../../specs/thd-visualizacion-calidad-energia.md` (repo padre) (sección "Repo: `app-datamaq`")
> **Bloques:** A1 (THD_V por fase) · A2 (THD_I por fase con fiabilidad)

---

## 1. Objetivo y Contexto

**Objetivo:** que el usuario vea THD_V y THD_I por fase (R, S, T) en el detalle del medidor sin que
el THD_I engañe.

- **A1 — THD_V:** tarjeta con una fila por fase. Estado `optimo | critico | vacio` contra el límite
  de 5 % de la ficha `distorsion-armonica` de `criteriosNormativos.ts`. Dato: `thd_v_pct` del DTO
  existente.
- **A2 — THD_I con fiabilidad:** el backend enviará `thd_i_fiable` por fase. Si es `true` se muestra
  el valor. Si es `false`, `null` o ausente se muestra "sin dato fiable" con el motivo
  _"corriente baja: THD no representativo"_, y el valor crudo solo dentro de un `<details>`. Nunca
  como número principal ni como gauge. **La app no decide la fiabilidad; solo la muestra.**

**Fuera de alcance:** montar `SgeBalanceEnergiaCard` / `SgeCusumChart`; eliminar huérfanos; check
automático de componentes sin importador; armónicos individuales (Bloque C del spec padre); TDD (faltan
IL e Isc); cambios de contrato más allá de `thd_i_fiable`.

**Certezas verificadas (2026-10-09, árbol limpio en `main`):**

- `core/schemas/telemetria.ts:83-97` — `MedicionFaseSchema` tiene `thd_v_pct` y `thd_i_pct`
  (`numeroNullable.optional()`), **no** tiene `thd_i_fiable`.
- `features/telemetria/dominio/umbrales.ts` — no hay umbral de THD. El 5 % solo existe como texto
  en `criteriosNormativos.ts:125` (`limiteBadge: 'THD(V) ≤ 5.0%'`).
- `features/telemetria/dominio/calidadEnergia.ts:48` — `clasificarTension` es el patrón de referencia
  (devuelve `'vacio'` ante `null`/`NaN`).
- `ningún componente` consume hoy `thd_v_pct` / `thd_i_pct` (grep de `src/`).
- `SgeBalanceEnergiaCard.vue` está huérfano (ningún importador); no se toca.
- **Montaje — qué ocupa hoy el detalle del medidor:** `views/DashboardView.vue` monta
  `LatestReadingCard` (l.497 y l.569) → `DispositivoLatestReading` → `PhaseReadingsTable`
  (voltaje, corriente, potencia por fase). Dentro del bloque colapsable "análisis avanzado"
  (`data-test="slot-analisis-avanzado"`, grid `lg:grid-cols-3`) está `VoltageGaugesCard` en
  `data-test="contenedor-voltage-gauges"` (l.633).
- `src/app/views/MaquinasPage.vue` **no** participa del detalle del medidor: es la vista de máquinas
  (ver §3 para la decisión de montaje).

**Dependencias:** ninguna de backend. Todo se prueba con DTO mock. El campo `thd_i_fiable` es
opcional: sin backend, la UI muestra el estado "sin dato fiable" para THD_I (tratamiento de `None`).

---

## 2. Dominio & Puertos

Sin puertos nuevos. Funciones puras en `features/telemetria/dominio/`.

### 2.1 `umbrales.ts`

```ts
/** Límite de distorsión armónica total de tensión por fase (ficha `distorsion-armonica`, 5 %). */
export const UMBRAL_THD_V_MAX_PCT = 5.0
```

### 2.2 `calidadEnergia.ts`

```ts
export type EstadoThd = 'optimo' | 'critico' | 'vacio'

/** THD_V por fase contra UMBRAL_THD_V_MAX_PCT. null/NaN → 'vacio'. */
export function clasificarThdTension(thdPct: number | null | undefined): EstadoThd

/**
 * Presentación de THD_I según la fiabilidad informada por el backend.
 * La app NO calcula fiabilidad: solo interpreta `thd_i_fiable`.
 */
export type PresentacionThdI =
  | { tipo: 'valor'; valorPct: number }
  | { tipo: 'sin_dato_fiable'; motivo: string; valorCrudoPct: number | null }

export function presentarThdI(
  thdIPct: number | null | undefined,
  fiable: boolean | null | undefined,
): PresentacionThdI
```

Reglas de `presentarThdI`:

- `fiable === true` y `thdIPct` válido → `{ tipo: 'valor', valorPct }`.
- En cualquier otro caso (`false`, `null`, `undefined`) → `{ tipo: 'sin_dato_fiable', motivo: MOTIVO_THD_I_NO_FIABLE, valorCrudoPct }`,
  con `valorCrudoPct` = `thdIPct` si es número válido, si no `null`.
- `MOTIVO_THD_I_NO_FIABLE = 'corriente baja: THD no representativo'` (constante exportada).

**Por qué `None` = no fiable:** el contrato del spec padre dice que `None` o ausente se trata como
`false`. Mostrar un porcentaje sin confirmación de representatividad sería exactamente el engaño que
este bloque evita.

---

## 3. Casos de Uso & DTOs

### 3.1 DTO (contrato, lado app)

`MedicionFaseSchema` gana **un** campo:

```ts
thd_i_fiable: z.boolean().nullable().optional(),
```

No se cambia nada más del contrato.

### 3.2 Componente nuevo

`features/telemetria/components/DistorsionArmonicaCard.vue`

- **Props:** `instantanea: LecturaInstantanea | null`, `fasesConTi?: string` (mismo criterio que
  `VoltageGaugesCard`: solo se muestran fases con TI; default `'R,S,T'`).
- **Render:** `BaseCard`-like con título "Distorsión armónica (THD)". Tabla de 3 filas (R, S, T):
  - Columna **THD_V**: valor `x,x %` + badge de estado (`optimo` / `critico` / `vacio` → "Sin dato").
    Límite visible: "≤ 5 %".
  - Columna **THD_I**:
    - `tipo === 'valor'` → número principal.
    - `tipo === 'sin_dato_fiable'` → texto "Sin dato fiable" + motivo en `text-xs`. Sin gauge.
      El valor crudo solo dentro de `<details>` ("Ver valor crudo") con el porcentaje.
- Sin gráficos. Sin lógica de decisión de fiabilidad.

### 3.3 Montaje

**Decisión (sección 3 de la spec):** `DistorsionArmonicaCard` se monta en `DashboardView.vue`, dentro
del mismo bloque "análisis avanzado", **al lado de `VoltageGaugesCard`** en un contenedor propio
`data-test="contenedor-distorsion-armonica"`.

**Por qué:**

- `DashboardView` ya es el punto que compone las tarjetas del detalle del medidor (las compone
  `features/telemetria`, sin importar otra feature). No cruza FSD.
- `MaquinasPage` (`src/app/views/`) es de máquinas y no es el detalle del medidor: no es el lugar.
- No se usa `PhaseReadingsTable` como columna nueva: es una tabla de lectura básica usada por
  `DispositivoLatestReading`; meter THD ahí mezclaría estados normativos en una tabla operativa.

---

## 4. Matriz de Pruebas (TDD)

Orden RED → GREEN por bloque.

| #   | Archivo de test                                                          | Caso                                                                           | Esperado                                                                       |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| T1  | `tests/unit/dominio/calidadEnergia.test.ts`                              | `clasificarThdTension(null/undefined/NaN)`                                     | `'vacio'`                                                                      |
| T2  | idem                                                                     | `clasificarThdTension(4.9)`, `(5.0)`                                           | `'optimo'`                                                                     |
| T3  | idem                                                                     | `clasificarThdTension(5.01)`, `(992.5)`                                        | `'critico'`                                                                    |
| T4  | `tests/unit/dominio/umbrales.test.ts`                                    | `UMBRAL_THD_V_MAX_PCT === 5.0`                                                 | ✔                                                                              |
| T5  | `tests/unit/dominio/calidadEnergia.test.ts`                              | `presentarThdI(12, true)`                                                      | `{tipo:'valor', valorPct:12}`                                                  |
| T6  | idem                                                                     | `presentarThdI(992.5, false)`                                                  | `sin_dato_fiable`, motivo exacto, `valorCrudoPct: 992.5`                       |
| T7  | idem                                                                     | `presentarThdI(992.5, null)` y `(…, undefined)`                                | `sin_dato_fiable`                                                              |
| T8  | idem                                                                     | `presentarThdI(null, true)`                                                    | `sin_dato_fiable`, `valorCrudoPct: null`                                       |
| T9  | `tests/unit/core/schemas/telemetria.test.ts` (o el existente de schemas) | `MedicionFaseSchema` parsea `thd_i_fiable` `true` / `false` / `null` / ausente | pasa en los cuatro                                                             |
| T10 | `tests/component/DistorsionArmonicaCard.spec.ts`                         | mock DTO con THD_V 3 % / 7 % / null                                            | badges `optimo` / `critico` / "Sin dato"                                       |
| T11 | idem                                                                     | THD_I con `thd_i_fiable: true`                                                 | muestra número, sin texto de motivo                                            |
| T12 | idem                                                                     | THD_I con `thd_i_fiable: false`                                                | muestra "Sin dato fiable" + motivo, número **no** visible fuera de `<details>` |
| T13 | idem                                                                     | THD_I con `thd_i_fiable` ausente                                               | igual que T12                                                                  |
| T14 | idem                                                                     | `instantanea: null`                                                            | estado vacío sin errores                                                       |

Los tres estados de fiabilidad (T11–T13) se prueban con mocks; el backend no es necesario.

---

## 5. Criterios del Gauntlet

- `vue-tsc --noEmit` sin errores.
- `vitest run` verde en T1–T14; cobertura de `calidadEnergia.ts` y `DistorsionArmonicaCard.vue` sin
  regresión respecto a la línea base.
- `eslint` y `prettier --check` sobre los archivos tocados.
- `node test_architecture.mjs` verde (FSD: el componente vive en `features/telemetria`; no importa
  otra feature).
- Verificación cruzada del padre (no bloqueante para cerrar el commit de UI):
  `grep -rn "thd_i_fiable" src` aparece en schema, dominio y componente.
- Gauntlet completo (`scripts/pre-push.sh` o `npm run gauntlet`) antes del reporte de cierre.
  **No se hace push** sin autorización del dueño.

---

## Commits previstos (atómicos, español, staging explícito)

1. `docs(specs): spec THD por fase y corrección de referencia en criterio-distorsion-armonica`
2. `feat(dominio): umbral THD_V y presentación de THD_I con fiabilidad` (T1–T8)
3. `feat(schemas): thd_i_fiable opcional en MedicionFaseSchema` (T9)
4. `feat(ui): tarjeta de distorsión armónica por fase en el dashboard` (T10–T14 + montaje)
