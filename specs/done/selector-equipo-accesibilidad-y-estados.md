# SPEC — Tarjeta de selección de equipo: accesibilidad, estados y control muerto

**Estado:** terminada · reemplazada en parte (árbol y selector) por `specs/ui-por-rol.md`.

> **Documento:** `specs/done/selector-equipo-accesibilidad-y-estados.md`
> **Versión:** `1.0.0`
> **Estado al escribirla:** `aprobado`
> **Fecha:** `2026-09-13`
> **Autor:** DataMaq — Agustín Bustos (CEO)
> **Referencia:** auditoría de la tarjeta de ubicación (documento no conservado) (auditoría de origen, hallazgos
> H-3, H-4, H-5, H-6, H-9), `AGENTS.md` §Gate de bloqueo, WCAG 2.1 AA
> **Componente:** `src/features/telemetria/components/SelectorJerarquicoDispositivo.vue`
> **Montajes:** `src/features/telemetria/views/DashboardView.vue` (host completo),
> `src/app/views/CargasPage.vue` (host sin telemetría por nodo)

---

## 1. Objetivo y Contexto

La tarjeta de selección de equipo del Dashboard (rotulada "Qué estás viendo" desde `054bfd0`)
es el único punto de entrada para elegir sobre qué medidor se leen potencia, energía y calidad.
La auditoría auditoría de la tarjeta de ubicación (documento no conservado) encontró, con evidencia verificable en
código, cinco defectos que **no dependen de ninguna decisión de producto pendiente**:

1. **H-3 — fallo de carga silencioso:** el store `jerarquiaDispositivos` expone `cargando` y
   `error` (`stores/jerarquiaDispositivos.ts:16-17`, `:56-61`) y **ninguna vista los lee**
   (`grep -rn "jerarquia\.\(error\|cargando\)" src/` → 0 resultados). Si falla
   `GET /api/v1/planta/areas`, la tarjeta se ve idéntica a "todavía cargando" y a "no hay nada":
   rótulo y vacío, sin mensaje y sin reintento. En la misma pantalla, el error de telemetría sí
   tiene banner con reintento (`DashboardView.vue:225-257`).
2. **H-4 — estado de selección solo por color** (WCAG 1.4.1 / 4.1.2): zona, alimentador y
   dispositivo señalan "activo" únicamente por clase de borde/fondo; sin `aria-current`, sin
   ícono, sin texto.
3. **H-5 — `aria-expanded` faltante** en el botón de zona del árbol desktop, que expande/colapsa
   contenido con `v-if`. La misma vista ya lo implementa bien en "Análisis avanzado"
   (`DashboardView.vue:325-330`).
4. **H-6 — contraste insuficiente en tema claro:** `text-dm-primary` sobre `bg-dm-primary/15`
   mide **2.96:1** (umbral AA: 4.5:1) y sobre la superficie de la tarjeta **3.56:1**, en textos de
   10-11 px. El tema claro es seleccionable y persistente (`app/stores/theme.ts:50-58`).
   En tema oscuro los mismos pares pasan (4.96:1 y 5.91:1).
5. **H-9 — control muerto en `/cargas`:** el componente renderiza los chips "Σ Ver total
   agregado" por la sola condición `alimentador.id !== SIN_ASIGNAR`, pero `CargasPage.vue:45-49`
   no escucha `@seleccionar-nodo` ni pasa `:nodo-seleccionado-id`. El usuario toca y no ocurre
   nada, sin feedback.

**Objetivo:** cerrar esos cinco defectos sin cambiar el modelo de navegación, el copy de la
jerarquía ni el layout de la tarjeta.

**Decisiones aprobadas:**

- El estado de carga y de error se renderiza **dentro del componente** (fuente única), no
  duplicado en cada host.
- La capacidad "telemetría agregada por nodo" se declara explícitamente con la prop
  `permiteNodoAgregado`, cuyo **default es `false`**: un control que el host no puede atender no
  se dibuja. El Dashboard la habilita; `/cargas` no.
- El default `false` es deliberado (fail-safe) aunque obliga a tocar el helper de montaje de los
  tests existentes, que pasan a declarar la capacidad explícitamente.

**No-objetivos (fuera de alcance, requieren decisión de producto):**

- **H-1** Encabezado persistente con la identidad del equipo (`Sala › Tablero › Equipo`).
- **H-2** Aplanar la jerarquía cuando todos los equipos caen en `SIN_ASIGNAR`.
- **H-7** Subir el tamaño tipográfico y el target táctil del chip de total agregado.
- **H-8** Reescritura de copy y jerga ("alimentador", "Σ Ver total agregado", miga de pan).
- **H-10** Unificar o eliminar el selector plano `<details>` que sobrevive en `/cargas`.
- Eliminación de `lineasCount` (calculado y no renderizado, `:29`, `:51`, `:59`).

---

## 2. Requisitos funcionales

### Accesibilidad de estructura y estado

- **FR-A1 (encabezado semántico).** El rótulo visible de la tarjeta DEBE ser un `<h2>` con el
  texto actual `Qué estás viendo`. No se altera el copy; solo su semántica. Nivel 2 es correcto
  tanto en `/` (donde las tarjetas hermanas usan `<h2>` vía `BaseCard`) como en `/cargas`
  (donde `CargasView.vue:79` es el `<h1>` de la página).
- **FR-A2 (`aria-expanded`).** El botón `data-test="btn-arbol-area"` DEBE exponer
  `aria-expanded="true|false"` reflejando el estado real de expansión, y `aria-controls`
  apuntando al `id` del contenedor del subárbol, que DEBE ser estable y derivado de `area.id`.
- **FR-A3 (`aria-current`).** Todo ítem activo (zona mobile, alimentador mobile, dispositivo
  mobile, dispositivo del árbol desktop, chip de total agregado) DEBE exponer
  `aria-current="true"`. Los ítems inactivos NO DEBEN tener el atributo.
- **FR-A4 (señal no cromática).** Zona, alimentador y dispositivo activos DEBEN mostrar una marca
  visible además del color (✓), `aria-hidden="true"` para no duplicar el anuncio que ya hace
  `aria-current`.

### Estados de carga, error y vacío

Prioridad de renderizado: **error > cargando > vacío > árbol**.

- **FR-E1 (`cargando`).** Con `cargando === true` y sin error, la tarjeta DEBE mostrar un estado
  de carga identificable (`data-test="cargando-jerarquia"`, `role="status"` con texto accesible)
  y NO DEBE mostrar el árbol, la miga de pan ni el mensaje de vacío.
- **FR-E2 (`error`).** Con `error` no vacío, la tarjeta DEBE mostrar `role="alert"` con el
  mensaje recibido y un botón `data-test="btn-reintentar-jerarquia"` que emite `reintentar`. El
  error tiene prioridad sobre `cargando`.
- **FR-E3 (`vacío`).** Sin error, sin carga y con `dispositivos` vacío, la tarjeta DEBE mostrar
  un mensaje de vacío explícito (`data-test="sin-dispositivos"`) en lugar de una tarjeta en
  blanco.

### Capacidad declarada y cableado de los hosts

- **FR-C1 (gating).** Los chips `data-test="btn-drilldown-nodo-total"` y
  `data-test="btn-arbol-nodo-total"` SOLO DEBEN renderizarse si `permiteNodoAgregado === true` y
  el alimentador no es el pseudo-grupo `SIN_ASIGNAR`. Default de la prop: `false`.
- **FR-C2 (hosts).** `DashboardView.vue` DEBE pasar `permiteNodoAgregado`, `cargando`, `error` y
  manejar `@reintentar` invocando `jerarquia.cargarJerarquia()`. `CargasPage.vue` DEBE pasar
  `cargando`, `error` y `@reintentar`, y NO DEBE habilitar `permiteNodoAgregado`.

### Contraste y redacción

- **FR-V1 (contraste).** Ningún texto de la tarjeta DEBE usar `dm-primary` como color de texto
  (falla AA en tema claro). El chip activo DEBE pasar a `text-dm-text-0` sobre `bg-dm-primary/20`,
  conservando la identidad primaria en bordes y fondos (≥3:1, verificado).
- **FR-V2 (pluralización).** El conteo de equipos DEBE escribirse `1 dispositivo` / `N
dispositivos`, sin la forma `dispositivo(s)`.

---

## 3. Matriz de trazabilidad requisito → test

| Requisito | Test                                                                                 |
| --------- | ------------------------------------------------------------------------------------ |
| FR-A1     | `SelectorJerarquicoDispositivo.spec.ts` — "el rótulo de la tarjeta es un h2"         |
| FR-A2     | `SelectorJerarquicoDispositivo.spec.ts` — "el botón de zona expone aria-expanded"    |
| FR-A3     | `SelectorJerarquicoDispositivo.spec.ts` — "los ítems activos exponen aria-current"   |
| FR-A4     | `SelectorJerarquicoDispositivo.spec.ts` — "los ítems activos muestran una marca"     |
| FR-E1     | `SelectorJerarquicoDispositivo.spec.ts` — "muestra el estado de carga"               |
| FR-E2     | `SelectorJerarquicoDispositivo.spec.ts` — "muestra el error y emite reintentar"      |
| FR-E3     | `SelectorJerarquicoDispositivo.spec.ts` — "muestra el estado vacío"                  |
| FR-C1     | `SelectorJerarquicoDispositivo.spec.ts` — "sin la prop no renderiza el total"        |
| FR-C2     | `DashboardView.spec.ts` + `CargasPage.spec.ts` — cableado y ausencia del chip        |
| FR-V1     | `SelectorJerarquicoDispositivo.spec.ts` — "el chip activo no usa primary como texto" |
| FR-V2     | `SelectorJerarquicoDispositivo.spec.ts` — "pluraliza el conteo de equipos"           |

---

## 4. Criterios de aceptación

1. Los 4 tests existentes que hoy asumen los chips de total agregado siguen pasando (el helper de
   montaje declara `permiteNodoAgregado: true`, que es el modo del Dashboard).
2. `npm run gauntlet` completo en verde: ESLint, `vue-tsc`, Prettier, `test_architecture.mjs`,
   cobertura ≥85 % y build.
3. Sin cambios de copy visibles salvo la pluralización (FR-V2) y el reemplazo de color (FR-V1).
4. `AGENTS.md` §Gate de bloqueo respetado: tests RED antes de tocar `src/`.
