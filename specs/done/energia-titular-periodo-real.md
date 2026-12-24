# SPEC: Titular de "Energía activa" con el período real (X-Datos-Desde)

**Estado:** terminada

> **Documento:** `specs/done/energia-titular-periodo-real.md`
> **Estado al escribirla:** `aprobado` (2026-10-09, traspaso del padre `datamaq-2c`, tarea 1 de 4)
> **Módulos:**
>
> - `src/core/services/telemetry.ts` (`listarEnergiasAgregadasConCorte`)
> - `src/features/telemetria/stores/telemetria.ts` (`datosDesdeEnergias`)
> - `src/features/telemetria/dominio/tituloEnergia.ts`
> - `src/features/telemetria/views/DashboardView.vue` (una línea de cableado)
> - Contrato backend: `datamaq-telemetry/docs/frontend-integration-guide.md` §4.4 (desplegado en `597df6a`)

---

## 1. Objetivo y Contexto

**Objetivo:** que el titular de la tarjeta de energía muestre el período que el backend realmente
consultó, en vez del "últimos 30 días" fijo.

**Contexto (certezas verificadas 2026-10-09):**

- `GET /api/v1/telemetria/energy/{device_id}` responde el header `X-Datos-Desde` (ISO 8601 UTC):
  corte de retención más reciente. §4.4 dice que `days` se acota a ese corte **sin aviso en el body**
  (sin PRO, `days=30` devuelve 7 días). Hasta ahora la SPA no leía el header.
- `core/services/telemetry.ts` `listarEnergiasAgregadas` devuelve solo la lista; descarta `headers`.
  La lectura del header ya existe para otros endpoints (`leerDatosDesde`, mismo archivo).
- `dominio/tituloEnergia.ts` deduce el título de la **cantidad** de períodos con energía, no del corte
  real.

**Alcance:**

- Leer `X-Datos-Desde` del response de `energy` y guardarlo en el store.
- Si el corte es **posterior** al inicio pedido (ahora − 30 días, o − 12 meses), el titular dice
  `Energía activa (desde {fecha})`.
- Si el header falta, es inválido o el corte no limita el pedido, se conserva el texto actual
  (`tituloEnergia` sin cambios de comportamiento). Nunca rompe la carga.

**Fuera de alcance:** resolución de los gráficos (tarea 2); cambios de contrato del backend; el
selector del histograma.

---

## 2. Dominio & Puertos

Sin puertos nuevos.

- `tituloEnergia(rango, energias, datosDesde = null, ahora = new Date())`:
  - `datosDesde` inválido (`NaN`) o `null` → comportamiento actual.
  - `inicioPedido` = `ahora` − 30 días (`30d`) o `ahora` − 12 meses (`12m`).
  - `datosDesde > inicioPedido` → `Energía activa (desde {dd mmm aaaa})` en `es-AR`.
  - Si no, se aplica la lógica actual de conteo.
- Servicio: `listarEnergiasAgregadasConCorte(...)` → `{ items: EnergiaAgregada[], datosDesde: Date | null }`.
  `listarEnergiasAgregadas` queda como envoltorio que devuelve solo `items` (sin cambiar sus llamadores).

---

## 3. Casos de Uso & DTOs

- Sin cambios de schema: el body sigue siendo la lista de `EnergiaAgregadaSchema`.
- Store `telemetria`: nuevo estado `datosDesdeEnergias: Date | null`, escrito por la acción que carga
  energía.
- `DashboardView.vue`: pasa `telemetria.datosDesdeEnergias` como tercer argumento de `calcularTituloEnergia`.

---

## 4. Matriz de Pruebas (RED → GREEN)

| #   | Archivo                                    | Caso                                                                | Esperado                                    |
| --- | ------------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------- |
| T1  | `tests/unit/telemetry.test.ts`             | `listarEnergiasAgregadasConCorte` con header `x-datos-desde` válido | `datosDesde` = Date del header              |
| T2  | idem                                       | header ausente                                                      | `datosDesde: null`, `items` parseados       |
| T3  | idem                                       | header `no-es-fecha`                                                | `datosDesde: null`, sin lanzar              |
| T4  | `tests/unit/dominio/tituloEnergia.test.ts` | corte 3 días atrás con `30d`                                        | `Energía activa (desde …)`                  |
| T5  | idem                                       | corte 60 días atrás con `30d`                                       | título de conteo original (corte no limita) |
| T6  | idem                                       | `datosDesde = null`                                                 | título original                             |
| T7  | idem                                       | `datosDesde` = `new Date('x')` (inválido)                           | título original                             |
| T8  | idem                                       | corte 2 meses atrás con `12m`                                       | `Energía activa (desde …)`                  |

`ahora` se inyecta fijo en los tests de dominio para que no dependan del reloj.

---

## 5. Criterios del Gauntlet

- `vitest` verde (T1–T8 incluidos). `vue-tsc --noEmit` sin errores.
- `prettier --check` y `eslint` sobre los archivos tocados.
- `node test_architecture.mjs` verde (FSD: sin imports entre features).
- Gauntlet completo (`npm run gauntlet`) en verde antes del reporte. **Sin push** (lo hace el dueño).
