# SPEC: Detalle de la factura de un período (click en gráficos o tabla)

**Estado:** terminada

> **Documento:** `specs/done/detalle-factura-periodo.md`
> **Estado al escribirla:** `aprobado` (2026-09-28). El dueño pidió "hacer click en algún período para ver con
> mayor detalle" y eligió la opción "Desglose de la factura".
> **Fecha:** 2026-09-28
> **Módulos:**
>
> - `src/core/types/facturas.ts`, `src/core/dominio/agruparFacturas.ts` (Nº de factura por período)
> - `src/features/facturas/dominio/navegacionFactura.ts` (nuevo)
> - `src/features/facturas/composables/useFacturaSeleccionadaUrl.ts` (nuevo)
> - `src/features/facturas/components/SlotsSeleccionables.vue` (nuevo)
> - `src/features/facturas/components/DetalleFacturaPeriodo.vue` (nuevo)
> - `src/features/facturas/components/GraficoPotenciaFactura.vue`, `GraficoEnergiaFactura.vue`,
>   `TablaHistoricoFacturas.vue`
> - `src/features/facturas/views/FacturasView.vue`
> - `docs/parametros-url.md`

---

## 1. Objetivo y Contexto

**Objetivo:** al hacer click en un período (en cualquiera de los 3 gráficos o en la tabla) se abre un
panel con el desglose completo de la factura de ese mes. El período queda resaltado en toda la
página y en la URL.

**Contexto (certezas verificadas 2026-09-28):**

- `FacturasView.vue` muestra 3 gráficos (potencia punta, potencia fuera de punta, energía) y una
  tabla. Ninguno es interactivo.
- **Datos que no se muestran en ningún lado:** `diasFacturados`, `energiaActiva{Punta,Resto,Valle}Kwh`,
  `importePotenciaArs`, `importeEnergiaArs` y `valorEnergiaArsKwhPromedio`. El **Nº de factura** se
  pierde antes: `agruparFacturasPorPeriodo` no lo copia a `FacturaPeriodoDTO`.
- **Semántica según el informe de telemetry del 2026-09-28:**
  - `potenciaAdquirida*Kw` = demanda máxima registrada por el medidor.
  - `importePotenciaArs` = potencia contratada + excesos, **neto sin impuestos**.
  - `importeTotalArs` = total del 1.er vencimiento **con impuestos**.
- En `shared/ui` no hay drawer ni modal. `UnifilarDetalleDrawer` es de la feature `unifilar` y no se
  puede importar desde `facturas` (regla FSD).
- En el Dashboard, la query `periodo` ya significa otra cosa (el ancho de la ventana: `1h`, `8h`…;
  `docs/parametros-url.md`). **Se usa `factura` para no pisar ese nombre.**
- El comentario de `core/types/facturas.ts:1-6` todavía pone de ejemplo "Planta Alfa: EDELAP potencia,
  CAMMESA energía", que era el par falso. Se corrige de paso.

**Decisiones de UX:**

- **Panel dentro de la página, no modal.** Aparece arriba de los gráficos y deja los gráficos
  visibles para compararlos con el detalle. Al abrirse recibe el foco, y eso lo desplaza a la vista.
- **Selección enlazada.** Elegir un período lo resalta en los 3 gráficos y en la tabla a la vez.
- **Teclado (WCAG 2.1.1).** La tabla es el camino accesible: el período de cada fila es un `<button>`.
  Las zonas de click de los gráficos quedan fuera del orden de tabulación (`tabindex="-1"`,
  `aria-hidden`). Así se evitan 36 paradas de tabulación redundantes.
- Un mes sin factura (`s/f`) no se puede seleccionar: no hay nada que detallar.
- El exceso de potencia se marca con **texto** ("Exceso"), además del color (WCAG 1.4.1).
- **Etiquetas precisas:** "Adquirida (demanda máx. registrada)", "Cargo por potencia (neto)" y
  "Total factura (con impuestos)". Sin ellas, sumar potencia + energía no da el total, y el usuario
  lo lee como un error.

**Fuera de alcance:** el enlace a la telemetría del mes, métricas derivadas (% de uso de la potencia
contratada) y la tarjeta de costo estimado.

---

## 2. Dominio & Puertos

| Pieza                                                            | Contrato                                                                                                                                                                                                                                                                                             |
| :--------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FacturaPeriodoDTO`                                              | Suma `numeroFacturaPotencia: string \| null` y `numeroFacturaEnergia: string \| null`. `agruparFacturasPorPeriodo` los toma del documento de cada tipo.                                                                                                                                              |
| `vecinosPeriodo(periodos, actual)` (`features/facturas/dominio`) | `periodos`: los que tienen factura, en cualquier orden. Devuelve `{ anterior: string \| null; siguiente: string \| null }`: los períodos inmediatos, en orden cronológico, **entre los que tienen factura** (saltea los meses `s/f`). Si `actual` no está en la lista, devuelve ambos en `null`.     |
| `useFacturaSeleccionadaUrl()`                                    | `seleccionado: ComputedRef<string \| null>` (query `factura`, solo si cumple `PeriodoFacturaSchema`). `seleccionar(p)` usa `push`; `mover(p)` (◀ ▶) usa `replace`; `cerrar()` usa `replace` y quita la query. Conserva el resto de la query.                                                         |
| `SlotsSeleccionables.vue`                                        | Botones transparentes superpuestos al área de trazado (mismos slots que el gráfico). Props: `periodos: { periodo; seleccionable }[]`, `seleccionado`, `paddingLeft`, `paddingRight`, `ancho`. Emite `seleccionar(periodo)`. El slot seleccionado lleva un fondo tenue. `data-testid="slot-periodo"`. |
| Gráficos                                                         | Nueva prop `seleccionado?: string \| null` y evento `seleccionar`. El overlay solo existe si `tieneDatos`.                                                                                                                                                                                           |
| `TablaHistoricoFacturas.vue`                                     | Prop `seleccionado`, evento `seleccionar`. El período es un `<button aria-pressed>`; la fila seleccionada va resaltada; un click en cualquier parte de la fila también la selecciona.                                                                                                                |
| `DetalleFacturaPeriodo.vue`                                      | Props `factura`, `anterior`, `siguiente`. Emite `mover(periodo)` y `cerrar`. Raíz `tabindex="-1"`, con foco al montar y al cambiar de período.                                                                                                                                                       |
| URL inválida                                                     | Si `factura` no existe entre las facturas ya cargadas de la planta, se limpia con `replace` y el panel queda cerrado. Mientras la carga está en curso no se toca nada.                                                                                                                               |

---

## 3. Casos de Uso & DTOs

- **CU-1:** click en el slot 2024-09 de cualquier gráfico → URL `?factura=2024-09` (push). Se abre el
  panel "Factura 2024-09" y el slot y la fila de 2024-09 quedan resaltados.
- **CU-2:** el panel muestra:
  - proveedor(es) con su Nº, tarifa y días facturados;
  - la tabla Punta / Fuera de punta × Contratada / Adquirida / Exceso, con "Exceso" marcado si es > 0;
  - la energía Punta / Resto / Valle / Facturada;
  - el cargo por potencia (neto), el cargo por energía, el total (con impuestos) y el $/kWh
    promedio.
  - Cada valor ausente se muestra como "—". Si no hay documento de energía, la sección de energía
    dice "Sin factura de energía cargada".
- **CU-3:** ◀ ▶ recorren los meses con factura, salteando los `s/f`. En los extremos quedan
  deshabilitados (`deshabilitado`). Usan `replace`.
- **CU-4:** ✕ cierra el panel y quita `factura` de la URL (replace). El botón ◀ del navegador después
  de abrir también lo cierra (porque la apertura fue un push).
- **CU-5:** abrir `…/facturas?factura=2024-09` directamente abre el panel cuando terminan de cargar
  las facturas. Con `?factura=2019-01` o `?factura=abc` no se abre panel y la query se limpia.
- **CU-6 (teclado):** Tab hasta el botón "2024-09" de la tabla, Enter → se abre el panel con el foco
  puesto en él.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                          | Caso                                                                                                                                             |
| :-- | :----------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | `tests/unit/dominio/agruparFacturas.test.ts`     | El período combinado trae `numeroFacturaPotencia` y `numeroFacturaEnergia`; con un solo documento, el otro es `null`.                            |
| T2  | `tests/unit/dominio/navegacionFactura.test.ts`   | `[2024-01, 2024-03, 2024-04]` desordenados, actual 2024-03 → `{2024-01, 2024-04}`.                                                               |
| T3  | idem                                             | Extremos → `anterior`/`siguiente` en `null`; `actual` ausente → ambos `null`.                                                                    |
| T4  | `tests/unit/useFacturaSeleccionadaUrl.test.ts`   | `?factura=2024-09` → `seleccionado` = `2024-09`; `?factura=abc` → `null`.                                                                        |
| T5  | idem                                             | `seleccionar` usa push y conserva el resto de la query; `mover` usa replace; `cerrar` usa replace y quita `factura`.                             |
| T6  | `tests/component/GraficosFacturas.spec.ts`       | Click en el slot de 2024-03 emite `seleccionar('2024-03')`; un slot `s/f` está deshabilitado; los conteos de `rect` existentes no cambian.       |
| T7  | idem                                             | Con `seleccionado: '2024-03'` ese slot tiene `data-seleccionado="true"` y los demás no.                                                          |
| T8  | `tests/component/TablaHistoricoFacturas.spec.ts` | Click en el botón del período emite `seleccionar` una sola vez; la fila seleccionada tiene `aria-pressed="true"` en su botón.                    |
| T9  | `tests/component/DetalleFacturaPeriodo.spec.ts`  | Muestra el Nº, "Exceso" cuando es > 0, "Total factura (con impuestos)" con el formato ARS, y "Sin factura de energía cargada" si no hay energía. |
| T10 | idem                                             | ◀ deshabilitado sin `anterior`; ▶ emite `mover(siguiente)`; ✕ emite `cerrar`.                                                                    |
| T11 | `tests/component/FacturasView.spec.ts` (nuevo)   | Con `?factura=2024-09` y facturas cargadas → el panel se ve; con un período inexistente → `router.replace` sin `factura`.                        |
| T12 | existentes                                       | Siguen pasando sin relajarse. Solo se agregan los dos campos nuevos a los fixtures tipados `FacturaPeriodoDTO`.                                  |

---

## 5. Criterios del Gauntlet

- `npm run gauntlet` en verde (pre-push). En el commit: T1–T12, `vue-tsc`, ESLint, Prettier y el
  test de arquitectura.
- `features/facturas/dominio/` sin Vue. `features/facturas` no importa otras features.
- `docs/parametros-url.md` documenta la query `factura` de la ruta `facturas`.
