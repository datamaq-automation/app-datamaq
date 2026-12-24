# SPEC — Mitigación Frontend: Empty State de Onboarding Sin Plantas Configuradas

**Estado:** terminada

> **Documento:** `specs/done/empty-state-sin-plantas.md`
> **Versión:** `1.0.0`
> **Estado al escribirla:** `propuesto`
> **Fecha:** `2026-09-16`
> **Componente:** `src/features/telemetria/components/SelectorJerarquicoDispositivo.vue`
> **Store:** `src/features/telemetria/stores/jerarquiaDispositivos.ts`
> **Montajes:** `src/features/telemetria/views/DashboardView.vue`, `src/app/views/CargasPage.vue`
> **Referencia:** Heurística de Nielsen #9 (Recuperación de errores), Heurística #1 (Visibilidad del estado)

---

## 1. Contexto y Problema

Cuando un usuario u organización aún no tiene dada de alta una planta en el backend de telemetría, las peticiones a `GET /api/v1/planta/areas` y `GET /api/v1/planta/unifilar` devuelven HTTP `404 Not Found` con el detalle `"No se encontraron plantas configuradas."`.

Hasta hoy, el cliente frontend trataba este escenario como un error técnico no controlado:

1. `jerarquiaDispositivos.ts` almacenaba el mensaje en `error`.
2. `SelectorJerarquicoDispositivo.vue` renderizaba una alerta roja (`role="alert"`) con un botón _"Reintentar"_.
3. El usuario oponente presionaba _"Reintentar"_ y caía en un bucle continuo de respuestas `404`, saturando logs y generando confusión.

## 2. Criterios de Aceptación (Gherkin)

### Escenario 1: Detección de organización sin plantas

- **Dado** que el backend responde `404` o con el detalle `"No se encontraron plantas configuradas"` al cargar la jerarquía de planta,
- **Cuando** se ejecuta `cargarJerarquia()`,
- **Entonces** el store `jerarquiaDispositivos` establece `sinPlantasConfiguradas = true`,
- **Y** el campo `error` permanece en `null`,
- **Y** no se registra un error bloqueante en la consola (`logWarn` en su lugar).

### Escenario 2: Renderizado de Empty State asistido en el selector

- **Dado** que `sinPlantasConfiguradas` es `true`,
- **Cuando** se monta `SelectorJerarquicoDispositivo`,
- **Entonces** se renderiza un contenedor informativo con `data-test="sin-plantas-configuradas"`,
- **Y** se explica que la organización no tiene plantas dadas de alta,
- **Y** no se muestra el banner de alerta de error (`data-test="error-jerarquia"`),
- **Y** no se muestra ningún botón _"Reintentar"_.

### Escenario 3: Preservación de errores transitorios de red

- **Dado** que ocurre un error 500, timeout o falla de red,
- **Cuando** se ejecuta `cargarJerarquia()`,
- **Entonces** el store establece `sinPlantasConfiguradas = false` y `error = mensaje`,
- **Y** `SelectorJerarquicoDispositivo` muestra la alerta roja con botón _"Reintentar"_.

## 3. Matriz de Pruebas (TDD RED → GREEN)

1. `tests/unit/jerarquiaDispositivosStore.test.ts`:
   - `it('marca sinPlantasConfiguradas en true y error en null cuando la API responde 404')`
   - `it('marca sinPlantasConfiguradas en true cuando el error contiene "No se encontraron plantas"')`
   - `it('mantiene error y sinPlantasConfiguradas en false ante fallas de red')`
2. `tests/component/SelectorJerarquicoDispositivo.spec.ts`:
   - `it('muestra el estado vacío asistido de sin plantas y oculta alerta y reintento')`
