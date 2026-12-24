# SPEC: Gráfico de energía con el período real y día de la semana

**Estado:** terminada

> **Documento:** `specs/done/energia-periodo-real.md`
> **Estado al escribirla:** `aprobado` (2026-09-24, pedido del dueño: "procede con la recomendación")
> **Fecha:** 2026-09-24
> **Módulos:**
>
> - `src/features/telemetria/dominio/tituloEnergia.ts` (nuevo)
> - `src/features/telemetria/views/DashboardView.vue`
> - `src/features/telemetria/components/EnergyChart.vue`

---

## 1. Objetivo y Contexto

**Objetivo:** que la tarjeta de energía no diga "últimos 30 días" cuando muestra menos, y que el
tooltip de cada barra diaria diga qué día de la semana es.

**Contexto (certezas verificadas 2026-09-24):**

- `DashboardView.vue` (`tituloEnergia`) arma el título solo con el rango pedido (`30d` / `12m`).
- El backend acota `days=30` por retención sin avisar (`datamaq-telemetry`,
  `consultar_telemetria.py:278-279`); sin PRO la retención es de 7 días. El endpoint `energy` no
  manda `X-Datos-Desde`. Análisis completo: documento "Histograma de consumo: rango seleccionable
  para nodo y dispositivo" (delegado al backend).
- `EnergyChart.vue` descarta el período con `energia_activa_neta_kwh === null` (el primero, sin
  referencia) y el tooltip diario muestra `dd/mm/aaaa`.

**Alcance:** solo frontend y con los datos que ya llegan: se cuentan los períodos con energía.
**Fuera de alcance:** `X-Datos-Desde` en `energy` (backend) y el selector del histograma.

---

## 2. Dominio & Puertos

`features/telemetria/dominio/tituloEnergia.ts`:

| Función                          | Contrato                                                                                                                                                                                                                                                                  |
| :------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tituloEnergia(rango, energias)` | `n` = períodos con `energia_activa_neta_kwh` numérico. Pedido `30d` → 30 días; `12m` → 12 meses. Si `n === 0` o `n >= pedido`: título actual. Si `0 < n < pedido`: `Energía activa (n de 30 días disponibles)` / `(n de 12 meses disponibles)`, en singular si `n === 1`. |

---

## 3. Casos de Uso & DTOs

- **CU-1:** medidor sin PRO (7 días de retención) → "Energía activa (7 de 30 días disponibles)".
  Principio: correspondencia entre el sistema y el mundo real (Nielsen #2): el título no puede
  prometer un período que el gráfico no muestra.
- **CU-2:** sin datos → título actual; el gráfico ya muestra su estado vacío.
- **CU-3:** tooltip diario → `dom 20/09/2026` (día de la semana abreviado + fecha). El mensual no
  cambia.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                    | Caso                                                                                         |
| :-- | :----------------------------------------- | :------------------------------------------------------------------------------------------- |
| T1  | `tests/unit/dominio/tituloEnergia.test.ts` | 30 períodos válidos en `30d` → "Energía activa (últimos 30 días)".                           |
| T2  | idem                                       | 7 válidos + 1 `null` en `30d` → "Energía activa (7 de 30 días disponibles)".                 |
| T3  | idem                                       | 1 válido → singular "(1 de 30 días disponible)"; 3 en `12m` → "(3 de 12 meses disponibles)". |
| T4  | idem                                       | Lista vacía → título actual (`30d` y `12m`).                                                 |
| T5  | `tests/component/EnergyChart.spec.ts`      | Tooltip diario de `2026-09-20` contiene `dom` y `20/09`.                                     |

---

## 5. Criterios del Gauntlet

`npm run gauntlet` en verde; ningún test existente relajado; solo los módulos listados.
