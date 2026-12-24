# SPEC: Energía registrada por el medidor de la distribuidora (EDELAP)

**Estado:** terminada

> **Documento:** `specs/done/energia-registrada-edelap.md`
> **Estado al escribirla:** `aprobado` (2026-09-29, dueño: "Aprobada tal cual, implementala").
> **Origen:** bloque `## Repo: app-datamaq` de `../specs/done/energia-registrada-edelap.md` (repo padre).
> **Decisiones:** `decisions/2026-09-28_energia-registrada-edelap.md` (D1–D6, repo padre).
> **Contrato:** `docs/facturas-y-costo-estimado.md` de `datamaq-telemetry` (reemplaza al informe citado al escribirla). Producción ya
> manda los campos (verificado 2026-09-29).
> **Módulos:**
>
> - `src/core/schemas/facturas.ts`, `src/core/types/facturas.ts`
> - `src/core/dominio/agruparFacturas.ts`
> - `src/features/facturas/components/TablaHistoricoFacturas.vue`, `DetalleFacturaPeriodo.vue`,
>   `GraficoEnergiaFactura.vue`, `MarcasSinFactura.vue`
> - `src/features/facturas/views/FacturasView.vue` (título de la tarjeta del gráfico)

---

## 1. Objetivo y Contexto

**Objetivo:** mostrar en la página de Facturas la energía registrada por el medidor de la
distribuidora, con su propio rótulo, sin mezclarla nunca con la energía facturada (D5).

**Alcance:**

- `src/core/schemas/facturas.ts` y `src/core/types/facturas.ts`: campos nuevos del documento
  (opcionales/`nullable().default(null)`, para no romper contra un backend viejo) y en
  `FacturaPeriodoDTO`.
- `src/core/dominio/agruparFacturas.ts`: tomar la registrada **del documento de potencia**
  (hoy la energía sale solo de `docs.find(d => d.tipoDato === 'energia')`, línea 20).
- Componentes en `src/features/facturas/components/`:
  - `TablaHistoricoFacturas.vue`: hoy la columna "Energía" muestra `energiaFacturadaKwh`
    (línea 75). Agregar la registrada con su rótulo, por ejemplo "Energía registrada (medidor
    distribuidora)".
  - `DetalleFacturaPeriodo.vue`: hoy `tieneEnergia` depende de `proveedorEnergia` (línea 23) y las
    filas por franja son de la facturada (líneas 40-44). Agregar un bloque propio de registrada
    (activa por franja + total; reactiva por franja).
  - `GraficoEnergiaFactura.vue`: hoy grafica solo `energiaFacturadaKwh` (líneas 57, 69, 75).
    Cuando hay registrada y no facturada, graficar la registrada con su rótulo; cuando haya las
    dos en el mismo mes, que se distingan (D5). Respetar el tratamiento de meses sin dato de
    `613a4b8` ("s/f").
- Nunca etiquetar la registrada como "facturada" ni sumarla con la facturada.

**Fuera de alcance:** el separador decimal de `formatearEnergia` (`src/shared/utils/format.ts:27`,
`toFixed(2)`), que afecta al EnergyChart: tiene pendiente propio en `TODO.md`. Costo estimado.

**Certezas verificadas en este repo (2026-09-29):**

- `main` va 1 commit adelante de `origin` (`7d4f25c`, detalle de factura al hacer click), sin
  pushear, árbol limpio: se parte de ahí.
- `specs/done/facturas-planta-alfa-datos-reales.md` (aprobada e implementada) y `specs/done/detalle-factura-periodo.md`
  no se pisan: esta spec **agrega** una serie y un bloque; no cambia cómo se trata la facturada ni
  la navegación/selección.
- El título de la tarjeta del gráfico está en `FacturasView.vue:73` ("Energía facturada"): con la
  registrada dentro, ese título sería falso. Se cambia.
- `formatearEnergia` solo sabe kWh/MWh. Para la reactiva hace falta un formateador en kVArh.
- `FacturaPeriodoDTO` tiene todos los campos obligatorios (`number | null`): hay 8 archivos de test
  con fixtures tipados que ganan los 7 campos (en `null`, salvo los que prueban la registrada).
- Tokens de color disponibles: la facturada ya usa `--color-dm-success`; para la registrada se usa
  `--color-dm-info` (no usado en los gráficos de facturas).

---

## 2. Dominio & Puertos

| Pieza                                                                                    | Contrato                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| :--------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FacturaDistribuidoraDocumentoSchema`                                                    | Suma `energiaRegistrada{Punta,Resto,Valle,Total}Kwh` y `energiaReactiva{Punta,Resto,Valle}Kvarh`, los siete `z.number().nullable().default(null)`: un backend anterior al despliegue (campo ausente) se parsea como `null`.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `FacturaDistribuidoraDocumentoDTO`                                                       | Los mismos siete campos, `number \| null`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `FacturaPeriodoDTO`                                                                      | Los mismos siete campos, `number \| null`. Comentario: "energía que midió el medidor de la distribuidora (viene en el documento de potencia); **no** es energía facturada ni se suma con `energiaFacturadaKwh`".                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `agruparFacturasPorPeriodo`                                                              | Los siete salen **solo** de `potencia?.campo ?? null`. `energiaFacturadaKwh` y `energiaActiva*Kwh` siguen saliendo solo del documento de energía: la registrada nunca los rellena.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `formatearEnergiaReactiva(kvarh)` (`features/facturas/dominio/formatoFactura.ts`, nuevo) | `null` → "—"; `≥ 1000` → "`x.xx` MVArh"; si no, "`x.xx` kVArh". Misma forma que `formatearEnergia` (el separador decimal queda fuera de alcance igual que allá). Vive en la feature porque solo la usa Facturas.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GraficoEnergiaFactura.vue`                                                              | Dos series por slot: **facturada** (`energiaFacturadaKwh`, `--color-dm-success`, gradiente actual) y **registrada** (`energiaRegistradaTotalKwh`, `--color-dm-info`). Si en todo el rango hay una sola serie con datos, una barra centrada por slot como hoy. Si hay de las dos (en cualquier mes), cada slot se divide en dos columnas fijas (izquierda facturada, derecha registrada): la posición distingue, además del color. `null` = sin barra; `0` sí se dibuja. Leyenda con las series presentes: "Facturada" y "Registrada (medidor distribuidora)". `s/f` solo en el slot sin ninguna de las dos. Escala Y común a las dos series (misma magnitud, kWh). |
| `MarcasSinFactura.vue`                                                                   | Sin cambios de props. El tooltip del gráfico de energía dice "Sin factura de energía cargada": con la registrada, un mes marcado `s/f` no tiene ni factura de energía ni documento de potencia con registrada, así que sigue siendo cierto.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `TablaHistoricoFacturas.vue`                                                             | La columna "Energía" pasa a "Energía facturada" (misma celda). Columna nueva "Energía registrada (medidor distrib.)" con `formatearEnergia(energiaRegistradaTotalKwh)`. `min-w` de la tabla crece para la columna nueva.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DetalleFacturaPeriodo.vue`                                                              | El bloque "Energía activa" pasa a "Energía facturada" (mismo contenido y condición: `proveedorEnergia`). Bloque nuevo "Energía registrada (medidor distribuidora)" (`data-test="detalle-energia-registrada"`), visible si alguno de los siete campos no es `null`: fila activa Punta/Resto/Valle/Total (kWh) y fila reactiva Punta/Resto/Valle (kVArh). Nota breve: "Medida en media tensión, antes del transformador; no es la energía facturada." Si los siete son `null`, el bloque no aparece (no hay texto "sin registrada": Planta Alfa sin backend nuevo se ve igual que hoy).                                                                              |
| `FacturasView.vue`                                                                       | Título de la tarjeta: "Energía facturada" → "Energía".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Por qué columnas fijas y no barras superpuestas:** la registrada (MT, antes del trafo) y la
facturada del mismo mes no tienen por qué coincidir; superponerlas invita a leer la diferencia como
error o como "pérdida", y apilarlas sería sumarlas (prohibido por D5).

---

## 3. Casos de Uso & DTOs

- **CU-1 (Planta Alfa hoy):** 12 documentos EDELAP `potencia` con registrada y sin ningún documento de
  energía. Gráfico: una barra por mes (registrada, color info), leyenda solo "Registrada (medidor
  distribuidora)"; nada rotulado "facturada". Tabla: "Energía facturada" = "—", "Energía registrada"
  = 315.81 MWh en 2024-11. Detalle 2024-11: "Sin factura de energía cargada" en el bloque de
  facturada y el bloque de registrada con 68.31 / 187.51 / 59.99 MWh, total 315.81 MWh; reactiva
  29.54 / 83.30 / 23.20 MVArh.
- **CU-2 (las dos en el mismo mes):** documento de potencia con registrada + documento de energía
  con facturada del mismo período. Gráfico: dos barras en el slot (izquierda facturada, derecha
  registrada), leyenda con las dos. Tabla: dos columnas con su valor. Detalle: los dos bloques.
- **CU-3 (backend viejo):** documentos sin los campos nuevos → Zod los deja en `null`; la página
  se ve exactamente como antes (sin columna con datos, sin bloque de registrada, sin serie nueva).
- **CU-4 (solo facturada, sin registrada en ningún mes):** gráfico idéntico al actual (una barra
  centrada por slot, conteo de `rect` sin cambios).
- **CU-5 (ninguna de las dos):** estado vacío "Sin factura de energía cargada" (con facturas) o
  "Sin datos" (sin facturas), como hoy.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                             | Caso                                                                                                                                                                                                    |
| :-- | :-------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T1  | `tests/unit/facturasSchemas.test.ts`                | Un documento con los siete campos los conserva; uno sin ellos (backend viejo) los parsea en `null`.                                                                                                     |
| T2  | `tests/unit/dominio/agruparFacturas.test.ts`        | Período con potencia (registrada 315810) + energía (facturada 300000): `energiaRegistradaTotalKwh` = 315810 y `energiaFacturadaKwh` = 300000 — no se mezclan ni se suman.                               |
| T3  | idem                                                | Período con solo documento de potencia con registrada: `energiaFacturadaKwh` y `energiaActiva*Kwh` quedan en `null` (la registrada no los rellena).                                                     |
| T4  | idem                                                | La registrada de un documento `energia` (hipotético) se ignora: sale solo del de potencia.                                                                                                              |
| T5  | `tests/unit/dominio/formatoFactura.test.ts` (nuevo) | `null` → "—"; 950 → "950.00 kVArh"; 83304 → "83.30 MVArh".                                                                                                                                              |
| T6  | `tests/component/GraficosFacturas.spec.ts`          | Solo registrada (CU-1): no hay estado vacío, una barra por mes, la leyenda dice "Registrada (medidor distribuidora)" y el texto del gráfico no contiene "Facturada".                                    |
| T7  | idem                                                | Las dos en el mismo mes (CU-2): 2 `rect` en el slot, con `data-serie="facturada"` y `data-serie="registrada"`, y la de facturada a la izquierda (`x` menor).                                            |
| T8  | idem                                                | Mes con solo potencia sin registrada y sin facturada → `s/f`; mes con registrada → sin `s/f`.                                                                                                           |
| T9  | idem                                                | Tests existentes del gráfico de energía (T5–T8, T11 de specs previas) siguen pasando sin relajarse (CU-4, CU-5).                                                                                        |
| T10 | `tests/component/TablaHistoricoFacturas.spec.ts`    | Encabezados "Energía facturada" y "Energía registrada (medidor distrib.)"; con registrada 315810 y facturada `null` la fila muestra "—" y "315.81 MWh" en la columna correcta.                          |
| T11 | `tests/component/DetalleFacturaPeriodo.spec.ts`     | Con registrada: el bloque `detalle-energia-registrada` muestra punta/resto/valle/total en kWh/MWh y la reactiva en kVArh/MVArh; el bloque de facturada sigue diciendo "Sin factura de energía cargada". |
| T12 | idem                                                | Con los siete en `null`: el bloque de registrada no existe.                                                                                                                                             |
| T13 | existentes                                          | Siguen pasando sin relajarse. Solo se agregan los siete campos (en `null`) a los fixtures tipados.                                                                                                      |

---

## 5. Criterios del Gauntlet

- En el commit: T1–T13, `vue-tsc`, ESLint, Prettier y el test de arquitectura. `npm run gauntlet`
  completo corre en el pre-push (el push lo autoriza el dueño).
- `features/facturas/dominio/` sin Vue. `features/facturas` no importa otras features.
- Verificación de D5 por grep antes de cerrar: ningún `energiaRegistrada*` aparece junto a un rótulo
  "facturada" ni en una suma con `energiaFacturadaKwh` en `src/`.
- Verificación manual en el navegador (dueño o sesión con Chrome): Facturas de Planta Alfa muestra la
  registrada en la tabla, el detalle y el gráfico, con su rótulo.
- Al cerrar: reportar al padre (en texto, no editando el padre) para que marque el bloque
  `app-datamaq` y haga la verificación cruzada.
