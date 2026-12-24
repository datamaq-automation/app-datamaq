# SPEC: Carácter inductivo o capacitivo del FP en "Última lectura"

**Estado:** terminada

> **Documento:** `specs/done/fp-inductivo-capacitivo.md`
> **Estado al escribirla:** `aprobado` (2026-09-24, pedido directo del dueño)
> **Fecha:** 2026-09-24
> **Módulos:**
>
> - `src/shared/electrotecnia/potencia.ts`
> - `src/features/telemetria/components/PhaseReadingsTable.vue`
> - `src/features/telemetria/components/DispositivoLatestReading.vue`

---

## 1. Objetivo y Contexto

**Objetivo:** que el KPI "Factor de Potencia (FP)" de la tarjeta "Última lectura" diga si la carga es
**inductiva** (corriente en atraso, Q > 0) o **capacitiva** (corriente en adelanto, Q < 0).

**Certezas (verificadas 2026-09-24):**

- Convención de signos de carga en todo el sistema: Q inductiva +, capacitiva −
  (`datamaq-telemetry/src/domain/telemetria/servicios/agregador_dispositivos.py:115`; alerta
  `SOBRECOMPENSACION_REACTIVA` con Q ≤ −500 var en `evaluador_anomalias_fases.py:280`).
- `PhaseReadingsTable.vue` ya clasifica con `obtenerTipoReactiva(phi, q)` (función local): usa φ si
  existe (φ < 0 → inductivo, |φ| < 0,1° → sin clasificar) y si no el signo de Q (|Q| < 10 var → sin
  clasificar).
- El KPI de FP (`DispositivoLatestReading.vue`) muestra `factor_potencia_total` o, con anomalía de TI,
  la estimación simétrica del backend (`factor_potencia_estimado_simetrico`), que no trae signo.

**Alcance:** mover la regla a `shared/electrotecnia/potencia.ts` (sin cambiar su comportamiento) y
usarla en los dos componentes.

**Fuera de alcance:** cuadrantes de exportación (P < 0); FP por nodo.

---

## 2. Dominio & Puertos

| Función (`shared/electrotecnia/potencia.ts`) | Contrato                                                                                 |
| :------------------------------------------- | :--------------------------------------------------------------------------------------- |
| `caracterReactivo(phiGrados, qVar)`          | `'inductivo' \| 'capacitivo' \| null`, con la misma regla que `obtenerTipoReactiva` hoy. |

`PhaseReadingsTable` mapea a sus abreviaturas actuales (`Ind.` / `Cap.`), sin cambio visible.

---

## 3. Casos de Uso & DTOs

- **CU-1:** lectura con Q = 90 var → debajo del valor del FP, "Inductivo".
- **CU-2:** Q < 0 → "Capacitivo". Precisión: capacitivo no es "mejor"; suele indicar un banco de
  capacitores sobrecompensando.
- **CU-3:** con estimación simétrica (anomalía de TI) **no** se muestra el carácter: el signo de Q de la
  medición bruta no es confiable y la estimación no lo trae.
- **CU-4:** sin lectura, o |φ| < 0,1° / |Q| < 10 var → no se muestra nada.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                     | Caso                                                                                  |
| :-- | :------------------------------------------ | :------------------------------------------------------------------------------------ |
| T1  | `tests/unit/caracterReactivo.test.ts`       | φ = −30° → inductivo; φ = 20° → capacitivo; φ = 0,05° → `null`.                       |
| T2  | idem                                        | Sin φ: Q = 90 → inductivo; Q = −500 → capacitivo; Q = 5 → `null`; todo nulo → `null`. |
| T3  | `tests/component/LatestReadingCard.spec.ts` | Fixture con Q = 90 var → `kpi-fp-caracter` = "Inductivo".                             |
| T4  | idem                                        | Q = −800 var → "Capacitivo".                                                          |
| T5  | idem                                        | Con estimación simétrica o sin lectura → `kpi-fp-caracter` no existe.                 |

`PhaseReadingsTable.spec.ts` existente cubre que la tabla no cambia.

---

## 5. Criterios del Gauntlet

`npm run gauntlet` en verde; ningún test existente relajado; solo los módulos listados.
