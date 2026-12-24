# SPEC: Factura de la distribuidora — UI de carga e histórico (adelanto de frontend)

**Estado:** terminada

> **Documento:** `specs/done/factura-distribuidora.md`
> **Estado al escribirla:** `reconciliado` (2026-09-24 — el DTO provisorio se reemplazó por el contrato real de
> `datamaq-telemetry`, ver §2.2 y §2.5; ver también la respuesta de backend citada ahí)
> **Origen:** copiado del bloque `## Repo: app-datamaq` de
> `../../specs/done/factura-distribuidora.md` (repo padre), sección 1 sin modificar. Esta sesión
> completa 2–5.
> **Decisión aplicable:** `../../decisions/2026-09-24_factura-distribuidora-yaml.md` (repo padre)
> **Contrato de API:** reconciliado contra `datamaq-telemetry` (commits `c80f083..5d2c3a0`).
> Diferencias respecto a la hipótesis inicial documentadas en §2.5. Decisión pendiente del dueño:
> el formulario de subida queda **deshabilitado con aviso** (ver §2.5) porque la carga real es un
> flujo GitOps (script CLI + commit humano), no un endpoint — si el dueño invierte esa decisión,
> reabrir esta spec.
> **Corregido 2026-09-27:** el contrato de §2.2 (`FacturaDistribuidoraDTO` combinado, campos
> requeridos, campo `distribuidora`) quedó desactualizado — el backend real
> (`FacturaDistribuidoraResponseDTO`, `sge_dto.py:128`) entrega **un documento por proveedor**
> (potencia O energía, campos del otro tipo en `null`; ej. Planta Alfa factura potencia por EDELAP y
> energía por CAMMESA en el mismo período). El schema viejo descartaba en silencio esos
> documentos reales (`parsearLista` solo loguea, no rompe) — la página de Facturas de Planta Alfa
> quedaba sin datos pese a haber 2 facturas cargadas (**corrección 2026-09-28:** ese par "2026-08"
> resultó falso y el backend lo quitó; ver `specs/done/facturas-planta-alfa-datos-reales.md`). Corregido: `core/types/facturas.ts`
> ahora tiene `FacturaDistribuidoraDocumentoDTO` (el documento crudo, fiel al backend) y
> `FacturaPeriodoDTO` (la vista agregada por período que consume la UI, sin cambiar su forma
> `.vue`), con `agruparFacturasPorPeriodo` en `core/dominio/agruparFacturas.ts`. Commits
> `e97ccaa`, `e761fa9`. El resto de esta spec (§1, §3-§5: rutas, formulario deshabilitado,
> gráficos) sigue vigente sin cambios.
>
> **Módulos:**
>
> - `src/core/types/facturas.ts` (nuevo)
> - `src/core/schemas/facturas.ts` (nuevo)
> - `src/core/services/facturasService.ts` (nuevo)
> - `src/features/facturas/stores/facturasStore.ts` (reescrito — ver §1, nota sobre código
>   huérfano)
> - `src/features/facturas/components/FormularioSubidaFactura.vue` (nuevo)
> - `src/features/facturas/components/TablaHistoricoFacturas.vue` (nuevo)
> - `src/features/facturas/components/GraficoPotenciaFactura.vue` (nuevo)
> - `src/features/facturas/components/GraficoEnergiaFactura.vue` (nuevo)
> - `src/features/facturas/views/FacturasView.vue` (nuevo)
> - `src/app/views/FacturasPage.vue` (nuevo)
> - `src/app/router/index.ts` (ruta nueva)
> - `src/App.vue` (enlace de navegación nuevo)

---

## 1. Objetivo y Contexto

**Objetivo:** construir la UI de carga y visualización de la factura de la distribuidora —
subir el PDF mensual por planta y ver el histórico resultante (potencia adquirida/contratada/
excedida en kW y su tarifa en $/kW, energía facturada en MWh) — contra un contrato de API
provisorio, para no bloquear el frontend mientras `datamaq-telemetry` diseña el dominio real.

**Alcance:**

- Formulario/flujo de subida de un PDF de factura, asociado a una planta y a un período
  (mes/año), con estados de carga, éxito y error (incluido error de parseo del lado del backend,
  que hoy no existe pero se puede modelar como un 422/4xx genérico).
- Vista de histórico de facturas por planta: tabla o timeline por período.
- Gráfico(s) de potencia adquirida/contratada/excedida (kW) por período.
- Gráfico o serie de energía facturada (MWh) por período — separado del gráfico de potencia
  (AGENTS.md §5: potencia y energía no se mezclan en la misma serie/eje).
- DTO provisorio (a proponer y documentar, ejemplo de arranque, no definitivo).
- Endpoint(s) de subida y de consulta del histórico: mockeados/stubbeados en este repo hasta que
  exista el real.

**Fuera de alcance:**

- Cualquier lógica de negocio de parseo de PDF (vive en `datamaq-telemetry`).
- Conectar contra el endpoint real: eso es un cambio posterior, acotado al punto de integración,
  cuando el padre cierre la verificación cruzada.
- Decidir la ubicación final en la navegación si depende de decisiones de negocio no tomadas —
  se propone una ubicación siguiendo el patrón `*Page.vue` existente, no definitiva.

**Certezas verificadas en este repo al arrancar (2026-09-24):**

- `test_architecture.mjs` (releído en esta sesión, no asumido del `AGENTS.md`): batería 1
  (`check_layer_dependencies`) sigue vigente — `features/` no se importan entre sí; `shared/` y
  `core/` no importan `features/`. Lo que compone más de una feature va en `src/app/views/*Page.vue`
  (patrón `CargasPage.vue`, `MaquinasPage.vue`).
- Precedente de ruta con `plantaId` en el path desde `c3311cd`/`specs/done/planta-y-seleccion-en-path.md`
  (`/plantas/:plantaId/...`). Esta vista sigue el mismo contrato: `/plantas/:plantaId/facturas`.
  La factura es 1 organización : 1 planta : N facturas (dato del padre) — no hace falta el
  selector jerárquico de dispositivo (`SelectorJerarquicoDispositivo`) que usan Dashboard/Cargas,
  porque el recurso es de planta, no de dispositivo/nodo.
- **Código huérfano encontrado:** `src/features/facturas/stores/facturasStore.ts` ya existía,
  con una forma de `FacturaLuz` distinta a la del DTO provisorio del padre (sin `plantaId`, sin
  potencia adquirida/contratada/excedida, sin MWh; `registrarFactura` calcula una
  "`penalizacionEstimadaArs`" ad hoc). `grep -rn "useFacturasStore\|FacturaLuz" src` (fuera del
  propio archivo) no tiene resultados: ningún componente lo usa. Se reescribe en vez de
  extenderse, porque el DTO provisorio del padre es el contrato de partida de esta iniciativa y
  el cálculo de penalización ad hoc no está pedido en esta spec (existe una regla real de
  `cosFPMedido`/penalización reactiva en `organizaciones.yml`, no relacionada con este dato
  histórico — no reusar sin verificar contra esa fuente).
- No hay MSW ni ninguna librería de interceptación HTTP en `package.json`; el mockeo de datos en
  este repo, para lo que ya existe (`cargasService.test.ts`, etc.), se hace con `vi.mock('@/core/http/client')` a nivel de test, no con un servidor mock en runtime. Tampoco hay precedente de
  `<input type="file">` en `src/`: esta es la primera subida de archivo del repo.
- Convención explícita del repo (AGENTS.md vigente, sección "Diagrama Unifilar"): sin datos reales
  se muestra un estado vacío explícito, **nunca datos de ejemplo**. Por eso el "mockeo" de esta
  iniciativa se resuelve a nivel de test (fixtures en `vi.mock`), no con una capa de runtime que
  simule el backend y muestre facturas falsas en la app real — ver §2.4.
- `uplot` está en dependencias pero solo se usa para telemetría en tiempo real
  (`RealtimePowerChart.vue`); los gráficos de barras por período (`EnergyChart.vue`) usan un
  sistema propio de SVG + helpers (`shared/charts/escalas.ts`, `shared/charts/layout.ts`,
  componentes `shared/ui/charts/*`). Los gráficos de esta spec siguen ese segundo patrón por
  consistencia visual y porque el dato es por período (no una serie continua).
- `shared/utils/format.ts` tiene `formatearMonedaARS` (reusable para $/kW y $/MWh) y
  `formatearEnergia` (recibe kWh, no MWh — no se reusa tal cual, se formatea MWh localmente en el
  componente para no tocar un util compartido por una unidad que hoy no maneja).

**Ya hecho por el padre (no repetir):** decisión de avanzar en paralelo y el DTO provisorio
(ver `../../specs/done/factura-distribuidora.md` (repo padre), bloque `## Repo: app-datamaq`).

---

## 2. Dominio & Puertos

### 2.1. Ruta nueva

| Nombre     | Path                          | Query |
| :--------- | :---------------------------- | :---- |
| `facturas` | `/plantas/:plantaId/facturas` | —     |

Se agrega al router junto a las demás rutas con planta (`cargas`, `unifilar`) y un enlace en el
menú de navegación (`App.vue`, `enlacesNav`), siguiendo el mismo patrón (`base + '/facturas'`,
activo en `['facturas']`). No se reintroduce `?planta=` por query (precedente de
`planta-y-seleccion-en-path.md`).

### 2.2. DTOs (tipos de `core/types/facturas.ts`) — contrato real, reconciliado

```ts
export interface FacturaDistribuidoraDTO {
  id: string
  plantaId: string
  periodo: string // "YYYY-MM"
  distribuidora: string
  numeroFactura: string
  tarifa: string
  diasFacturados: number
  energiaActivaPuntaKwh: number
  energiaActivaRestoKwh: number
  energiaActivaValleKwh: number
  energiaFacturadaKwh: number
  potenciaContratadaPuntaKw: number
  potenciaContratadaFueraPuntaKw: number
  potenciaAdquiridaPuntaKw: number
  potenciaAdquiridaFueraPuntaKw: number
  potenciaExcedidaPuntaKw: number
  potenciaExcedidaFueraPuntaKw: number
  importePotenciaArs: number
  importeEnergiaArs: number
  importeTotalArs: number
  valorEnergiaArsKwhPromedio: number
}
```

Este es el `FacturaDistribuidoraResponseDTO` real de `datamaq-telemetry`, no la hipótesis inicial.
Ya no hay `FacturaSubidaRequest`: no existe un endpoint de escritura (ver §2.5).

### 2.5. Reconciliación contra el contrato real (2026-09-24)

Respuesta de `datamaq-telemetry` (commits `c80f083..5d2c3a0`), diferencias contra la hipótesis
§2.2/§2.3 original de esta spec:

1. **Path y verbo:** `GET /api/v1/sge/plantas/{plantaId}/facturas-distribuidora`, no
   `/api/v1/plantas/{plantaId}/facturas`. **No hay `POST`.** La carga de facturas es un flujo
   GitOps ya decidido (`decisions/2026-09-24_factura-distribuidora-yaml.md` (repo padre) puntos 4-6, repo
   padre): un script CLI (`scripts/importar_factura_distribuidora.py`) parsea el PDF e imprime el
   YAML para revisión humana y commit — `RepositorioOrganizacionesPort` es de solo lectura por
   diseño. Se ajustó: `subirFactura` y `FacturaSubidaRequest` se eliminaron de
   `facturasService.ts`/`core/types/facturas.ts`.
2. **Potencia discriminada Punta / Fuera de Punta:** la hipótesis asumía un escalar único
   (`potenciaAdquiridaKw`, etc.); el contrato real trae seis campos sufijados
   `...PuntaKw`/`...FueraPuntaKw` (tarifa de media tensión, dos franjas horarias). Esto **sí**
   tocó la UI más allá del mapper: `GraficoPotenciaFactura.vue` pasó de un único gráfico de 3
   series a aceptar una prop `franja: 'punta' | 'fueraPunta'` e instanciarse dos veces
   (`FacturasView.vue`); `TablaHistoricoFacturas.vue` muestra cada magnitud como par
   "Punta / Fuera de Punta".
3. **Energía en kWh, no MWh:** `energiaFacturadaKwh` (con el desglose
   `energiaActivaPuntaKwh`/`RestoKwh`/`ValleKwh`, no usado en el gráfico de esta iteración — solo
   se grafica el total). Como la unidad real coincide con lo que espera
   `shared/utils/format.ts::formatearEnergia`, se pudo reusar directo (ya no hace falta el
   formateador local de MWh que tenía el DTO provisorio).
4. **Sin `creadaEn`:** no viene en la respuesta (existe `cargada_en` en la entidad de dominio, no
   serializado). Se sacó del DTO y de la lógica de "resubida reemplaza el período" del store — ya
   no aplica, porque no hay resubida posible sin endpoint de escritura.
5. **Moneda:** confirmado ARS, sin campo de moneda separado (el nombre del campo la lleva,
   `...Ars`) — coincide con lo asumido.
6. **Campos nuevos no anticipados:** `distribuidora`, `numeroFactura`, `tarifa`, `diasFacturados`,
   el desglose de energía por franja, `importePotenciaArs`/`importeEnergiaArs`/`importeTotalArs`
   y `valorEnergiaArsKwhPromedio`. Se incorporaron al DTO tal cual; `TablaHistoricoFacturas.vue`
   muestra distribuidora, tarifa e importe total (el resto queda disponible en el DTO para uso
   futuro, no se agregó una columna por cada uno para no saturar la tabla).

**Decisión de esta sesión sobre el formulario de subida (autorizada por el dueño, 2026-09-24):**
no se saca de la UI; queda visible pero deshabilitado (`FormularioSubidaFactura.vue`), con un
aviso explicando que la carga es un proceso interno (GitOps), no una acción de esta pantalla. Si
el dueño decide más adelante invertir la decisión GitOps y exponer un endpoint de escritura, se
reactiva sin rehacer el resto de la vista.

### 2.6. Puerto (servicio) — `core/services/facturasService.ts`

```ts
export async function listarFacturas(plantaId: string): Promise<FacturaDistribuidoraDTO[]>
```

Solo lectura, contrato real:
`GET /api/v1/sge/plantas/{plantaId}/facturas-distribuidora`.

### 2.7. Estrategia de mockeo (decisión de esta sesión, sigue vigente tras la reconciliación)

No se agregó MSW (dependencia nueva) ni un servidor mock en runtime: siguiendo la convención ya
vigente del repo ("nunca datos de ejemplo" cuando no hay dato real), `facturasService.ts` llama a
`httpClient` contra el endpoint real. El mockeo vive **solo en los tests**, con
`vi.mock('@/core/http/client')` y fixtures locales, igual que `cargasService.test.ts`.

---

## 3. Casos de Uso & DTOs

### 3.1. `useFacturasStore` (`features/facturas/stores/facturasStore.ts`, Pinia, composition API

— mismo estilo que `stores/cargas.ts`)

Estado: `plantaId: string | null`, `facturas: FacturaDistribuidoraDTO[]`, `cargando: boolean`,
`error: string | null`. (Ya no hay `subiendo`: sin endpoint de escritura, ver §2.5.)

Acciones:

- `cargarHistorico(plantaId: string): Promise<void>` — llama `listarFacturas`, ordena por
  `periodo` ascendente (criterio defensivo, igual que `EnergyChart`), setea `error` legible en
  catch (no propaga el `ApiError` crudo a la vista).

Getters: `facturasOrdenadas` (por `periodo`), `tieneFacturas`.

### 3.2. Mapper de integración

No hace falta un mapper separado en esta iteración: `facturasService.ts` ya parsea con
`FacturaDistribuidoraSchema` (zod) directo a `FacturaDistribuidoraDTO`. Si el contrato real trae
nombres de campo distintos, la transformación se agrega ahí (`parsearSeguro`/`parsearLista` con
un `.transform()` de zod, o un mapeo explícito antes de validar) — ver `AGENTS.md` §4 del
`AGENTS.md` de este repo (parseo defensivo, no confiar en el shape crudo del backend).

### 3.3. Componentes

- `FormularioSubidaFactura.vue`: **deshabilitado a propósito** (ver §2.5) — sin props ni emits,
  renderiza los mismos campos (`periodo`, `archivo`) y el botón, todos `disabled`, con un aviso
  explicando el flujo GitOps. Se conserva el shape visual para poder reactivarlo sin rehacer la
  vista si el dueño invierte la decisión.
- `TablaHistoricoFacturas.vue`: tabla ordenada por período descendente (más reciente primero,
  criterio de lectura — no confundir con el orden ascendente que usan los gráficos para trazar
  cronológicamente), columnas período, distribuidora, tarifa, energía (`formatearEnergia`, kWh),
  potencia contratada/adquirida/excedida como par "Punta / Fuera de Punta", importe total
  (`formatearMonedaARS`). Estado vacío explícito si `facturas.length === 0` (sin placeholder de
  ejemplo).
- `GraficoPotenciaFactura.vue`: barras agrupadas por período, 3 series (adquirida, contratada,
  excedida en kW) **para una franja horaria** (`franja: 'punta' | 'fueraPunta'`, prop requerida —
  ver §2.5 punto 2), reusa `shared/charts/layout.ts` (`crearLayoutGrafico`),
  `shared/charts/escalas.ts` (`nivelesLinealesY`, `marcasEquiespaciadas`,
  `redondearMaximoLimpio`) y los componentes `EjeX`/`GrillaEjeY`/`MensajeSinDatos` de
  `shared/ui/charts/`. El posicionamiento de las 3 sub-barras por slot es manual (no
  `calcularBarrasPorSlot`, pensado para una única serie por slot) — documentado inline en el
  componente. `FacturasView.vue` lo instancia dos veces (Punta y Fuera de Punta).
- `GraficoEnergiaFactura.vue`: barras de una sola serie (`energiaFacturadaKwh`, formateada con
  `shared/utils/format.ts::formatearEnergia`) por período — mismo patrón que `EnergyChart.vue`
  pero sin selector de rango (no aplica: son períodos de facturación, no ventanas de 30d/12m),
  reusando `calcularBarrasPorSlot` igual que el original.
- `FacturasView.vue` (`features/facturas/views/`): compone formulario (deshabilitado) + los dos
  gráficos de potencia (uno por franja) + gráfico de energía + tabla, recibe `plantaId` como prop.
- `FacturasPage.vue` (`app/views/`): resuelve `plantaId` desde la ruta (`route.params.plantaId`,
  mismo patrón que otras `*Page.vue`), llama `cargarHistorico` al montar y al cambiar de planta,
  renderiza `FacturasView`.

---

## 4. Matriz de Pruebas

| #    | Módulo                    | Caso                                                                                                                     | Tipo      |
| ---- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------- |
| T1   | `facturasService`         | `listarFacturas` parsea una lista válida y descarta ítems inválidos (`parsearLista`, mismo criterio que `cargasService`) | unit      |
| T2   | `facturasService`         | `listarFacturas` propaga el error si la respuesta no es una lista                                                        | unit      |
| T4   | `facturas` (schema)       | `FacturaDistribuidoraSchema` rechaza `periodo` con formato distinto a `YYYY-MM`                                          | unit      |
| T5   | `facturas` (schema)       | `FacturaDistribuidoraSchema` acepta un DTO válido completo                                                               | unit      |
| T6   | `facturasStore`           | `cargarHistorico` ordena por `periodo` ascendente y setea `cargando`/`error` en las transiciones correctas               | unit      |
| T7   | `facturasStore`           | `cargarHistorico` en error deja `facturas` sin tocar y `error` con mensaje legible                                       | unit      |
| T8   | `facturasStore`           | `facturasOrdenadas`/`tieneFacturas` reflejan el estado ordenado por período                                              | unit      |
| T10  | `FormularioSubidaFactura` | muestra el aviso de flujo GitOps                                                                                         | component |
| T13  | `FormularioSubidaFactura` | deshabilita todos los campos y el botón                                                                                  | component |
| T14  | `TablaHistoricoFacturas`  | muestra estado vacío explícito sin facturas                                                                              | component |
| T15  | `TablaHistoricoFacturas`  | ordena las filas por período descendente                                                                                 | component |
| T15b | `TablaHistoricoFacturas`  | muestra los valores discriminados Punta / Fuera de Punta                                                                 | component |
| T16  | `GraficoEnergiaFactura`   | muestra `MensajeSinDatos` sin facturas; dibuja una barra por factura                                                     | component |
| T17  | `GraficoPotenciaFactura`  | muestra `MensajeSinDatos` sin facturas; dibuja 3 sub-barras por factura en cada franja (`punta`/`fueraPunta`)            | component |
| T18  | `FacturasPage`            | resuelve `plantaId` de la ruta y llama `cargarHistorico` al montar                                                       | component |

(T3, T9, T11, T12 de la matriz original quedaron sin objeto tras la reconciliación: no hay
`subirFactura`/`subir`/validación de subida — ver §2.5.)

Cobertura objetivo: ≥85% (umbral del gauntlet, `vitest --coverage`), igual que el resto del repo.

---

## 5. Criterios del Gauntlet

- `test_architecture.mjs` (5 baterías) sin violaciones nuevas: sin imports relativos entre capas,
  sin `any`, sin `export *` fuera de `features/{feature}/index.ts` (esta feature no agrega un
  `index.ts` barrel — no lo necesita, `FacturasPage.vue` importa directo desde
  `features/facturas/views/FacturasView.vue`, mismo patrón que `CargasPage.vue`), sin secretos
  quemados.
- `vue-tsc` sin errores nuevos.
- ESLint + Prettier sin violaciones nuevas (incluidos los `.yml` de `.github/workflows` si se
  tocan, que no es el caso acá).
- Vitest ≥85% de cobertura en los archivos nuevos.
- `npm run build` sin errores.
- Playwright (E2E): fuera de alcance de esta iteración — no hay backend real contra el cual correr
  un flujo de subida end-to-end; se deja para cuando se conecte el endpoint real (punto de
  integración, ver §2.4).
- No se introduce ninguna dependencia nueva (parsing de PDF, MSW, librería de gráficos) — todo se
  construye con lo que ya está en `package.json` (ver §2.7 y §3.3).

**Traspasada a hija:** — (esta spec ya es de la sesión hija) · **Bloque cerrado:** sí —
implementación reconciliada contra el contrato real de `datamaq-telemetry` (§2.5), gauntlet
completo en verde. Pendiente solo si el dueño decide invertir la decisión GitOps y habilitar un
endpoint de escritura (ver §2.5): en ese caso se reactiva `FormularioSubidaFactura.vue`.
