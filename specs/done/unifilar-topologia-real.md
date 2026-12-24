# Spec — Unifilar: topología real, sin fixture Localidad Norte

**Estado:** terminada

## 1. Objetivo y Contexto

El diagrama unifilar ya renderiza topología real a través de `layout2D`
(`calcularLayoutUnifilar` sobre `construirArbolUnifilar`), alimentado por
`GET /api/v1/planta/unifilar` (lista plana de nodos por `parent_id`/`es_virtual`).
Sin embargo, persisten residuos del fixture `semillaPlantaLocalidadNorte.ts` que **filtran
datos de ejemplo en el camino real**:

- `SvgUnifilarCanvas.trafoInfoDeNodo` vuelve a `props.topologia.trafo` (Dyn11 / 1000 kVA)
  cuando el nodo real no trae `metadatos_placa`.
- La acometida dinámica renderiza `props.topologia.tension_mt_V`/`frecuencia_hz`
  (13.2 kV / 50 Hz) en lugar de los datos del nodo real.
- El canvas conserva un branch `v-else` de fallback que dibuja la semilla Localidad Norte fija.
- El store mantiene `topologia`, `alimentadoresConTelemetria`, `demandaPlanta`,
  `cargaTrafoPorcentaje`, `cargaBarraPorcentaje`, `presentarNodoSeleccionado`,
  `alternarEstadoInterruptorAlimentador` y `asociarDispositivoAlimentador`, todos
  construidos sobre el fixture.

**Decisión (CEO, aprobada):** el diagrama está **vivo y aprobado**. Se elimina por
completo el cluster fixture; la única fuente de verdad pasa a ser la topología real.
No se re-bloquea el diagrama: se corrigen las fugas y se desmonta la semilla.

**Límites (fuera de alcance):** no se toca el backend (`datamaq-telemetry`), no se
modifica el contrato `plantaUnifilar`, no se reactiva `KonvaUnifilarCanvas` ni el
modo Konva, y no se reintroduce telemetría en vivo en el drawer (esa sección dependía
del modelo fixture `AlimentadorConTelemetria` y queda fuera hasta que exista un
contrato de telemetría por nodo real).

## 2. Dominio & Puertos

El dominio real se define en `core/types/plantaUnifilar.ts` (schemas Zod) y
`core/dominio/arbolUnifilar.ts` + `features/unifilar/dominio/layoutUnifilar.ts`:

- `NodoUnifilar` (plano: `id`, `parent_id`, `nombre`, `tipo` ∈ {acometida, transformador,
  tgbt, seccional, carga}, `nivel_tension` ∈ {MT, BT}, `device_id`, `es_virtual`,
  `es_pasante`, `orden`, `coordenadas`, `metadatos_placa`, `interruptor_cabecera`,
  `tension_nominal_V`).
- `ArbolUnifilar` / `NodoArbol` → `calcularLayoutUnifilar` → `LayoutUnifilar2D`
  (`NodoLayout2D`, `EnlaceLayout2D`).

Se **eliminan** los puertos/entidades del fixture:

- `features/unifilar/data/semillaPlantaLocalidadNorte.ts` (TOPOLOGIA_INICIAL).
- `features/unifilar/dominio/presentadorNodoUnifilar.ts`.
- `features/unifilar/dominio/potencia.ts` y `features/unifilar/dominio/alimentador.ts`.
- `core/schemas/unifilar.ts` y `core/types/unifilar.ts` (barrel muerto).
- Componentes: `NodoAlimentador.vue`, `PanelTelemetriaAlimentador.vue`,
  `KonvaUnifilarCanvas.vue`, `SimboloBarraColectora.vue`, `SimboloCapacitor.vue`.

Se **conservan** los símbolos compartidos (no-fixture) `SimboloAcometidaMT.vue`,
`SimboloTrafo.vue` (con `info` opcional, degradación a nombre) y `SimboloInterruptor.vue`.

## 3. Casos de Uso & DTOs

### 3.1. Store (`useUnifilarStore`)

Estado/derivados vivos:

- `topologiaConfigurada: boolean` (dinámico: `nodos.length > 0`).
- `modoVisualizacion: ModoVisualizacionUnifilar`.
- `nodoSeleccionadoId`, `plantaIdActual`, `nodosReales`, `dispositivosReales`,
  `resumenNodoSeleccionado`, `cargandoResumen`.
- `arbolUnifilar`, `layout2D`.
- `dispositivoActivo` (fallback al store de dispositivos).
- `nodoSeleccionado: NodoDetalleDTO | null` — **solo** nodos reales de `layout2D`.

Acciones: `inicializarConNodos`, `cargarTopologiaReal`, `seleccionarNodo`,
`setModoVisualizacion`.

### 3.2. DTO de presentación (reubicado en `types/unifilar.ts`)

```ts
export interface DatoNodo {
  etiqueta: string
  valor: string
}
export type TipoNodoDetalle = 'acometida' | 'transformador' | 'tgbt' | 'seccional' | 'carga'
export interface NodoDetalleDTO {
  tipo: TipoNodoDetalle
  titulo: string
  subtitulo: string
  datos: DatoNodo[]
}
```

El campo `alimentador` (telemetría en vivo del fixture) desaparece del DTO y del drawer.

### 3.3. Render del canvas (sin prop `topologia` ni `modo`)

- Transformador: `SimboloTrafo` recibe solo `nombre` (sin `info`), salvo que
  `metadatos_placa` contenga los campos completos de `TrafoInfo` — en la práctica,
  el nodo real no los trae, por lo que degrada a forma IEC + nombre.
- Acometida: `SimboloAcometidaMT` recibe `nombre` y `tension-v` = `nodo.tension_nominal_V`
  (opcional, sin frecuencia); sin dato, degrada a forma + nombre.
- No existe branch de fallback Localidad Norte.

## 4. Matriz de Pruebas (RED Suite)

### SvgUnifilarCanvas

1. **Transformador real sin `metadatos_placa`** → el texto NO contiene `Dyn11` ni `1000 kVA`.
2. **Acometida real sin `tension_nominal_V`** → el texto NO contiene `13.2 kV`.
3. **Topología dinámica con nodos** → renderiza `nodo-unifilar-dinamico`, enlaces e
   interruptor de cabecera (ya cubierto; se conserva).
4. **Sin nodos** → no existe branch de fallback Localidad Norte (no hay `SimboloCapacitor`/
   `SimboloBarraColectora`/`NodoAlimentador` en el DOM).

### Store

5. `inicializarConNodos` con nodos → `topologiaConfigurada=true`, `layout2D.nodos` correcto.
6. `inicializarConNodos` vacío → `topologiaConfigurada=false`, `layout2D` vacío.
7. `nodoSeleccionado` expone `metadatos_placa` e `interruptor_cabecera` de nodo real;
   un id desconocido devuelve `null`.
8. No existen `topologia`, `alimentadoresConTelemetria`, `potenciaActivaTotalPlantaW`,
   `cargaTrafoPorcentaje`, `alternarEstadoInterruptorAlimentador`, etc. (borrado verificado
   por tipo: los tests de caracterización del fixture se eliminan).

### Drawer

9. Drawer renderiza header (`tipo`/`titulo`/`subtitulo`) + `Especificaciones de Ingeniería`
   de un nodo real (ya cubierto; se conserva la aserción de `TGBT Usina`).
10. Drawer ya no depende de `alimentador` (la sección de telemetría en vivo se elimina).

## 5. Criterios del Gauntlet

- `npm run lint` → 0 errores / 0 warnings.
- `npm run type-check` (vue-tsc) → 0 errores.
- `npm run format:check` (Prettier) → 0 diferencias.
- `node test_architecture.mjs` → 0 violaciones.
- `npm run test:unit -- --coverage` → 100% tests, cobertura ≥ 85%.
- `npm run build` → exit 0.
