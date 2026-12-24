# SPEC: Entrada en frío por slug de planta (sin pedidos al backend con el slug)

**Estado:** terminada

> **Documento:** `specs/done/slug-planta-entrada-en-frio.md`
> **Estado al escribirla:** `aprobado` (2026-09-28, pedido del dueño: "Arreglo central")
> **Fecha:** 2026-09-28
> **Origen:** mensaje de la sesión `datamaq-telemetry` (2026-09-28): 404 al entrar a Facturas por
> slug.
> **Módulos:**
>
> - `src/features/telemetria/stores/dispositivos.ts`
> - `src/app/router/index.ts`
> - `src/features/facturas/stores/facturasStore.ts`

---

## 1. Objetivo y Contexto

**Objetivo:** que entrar directo (recarga, enlace pegado) a cualquier ruta `/plantas/:plantaId/…` con
un **slug** nunca le pida datos al backend con el slug, y que una respuesta vieja de facturas no pise
a la de la planta actual.

**Contexto (certezas verificadas 2026-09-28):**

- El backend solo acepta UUID de planta. La traducción slug → UUID la hace el frontend (decisión
  2026-09-25, `specs/done/slugs-legibles-en-url.md`). Esa spec (CU-1) pedía **esperar a
  `cargarPlantas()`** antes de resolver, pero la implementación no espera: cae al slug.
- `FacturasPage.vue:19-21` y `UnifilarPage.vue:20-22` calculan
  `plantaPorSlugOId(ruta)?.id ?? plantaIdRuta`. En el primer render el catálogo de plantas está
  vacío, así que el valor es el slug. `FacturasPage` llama a `cargarHistorico(slug)` en
  `onMounted`, y el backend responde 404. `UnifilarView` llama a `cargarTopologiaReal(slug)` y
  también recibe 404.
- `useSeleccionTelemetria.ts:44` (`plantaIdReal`) tiene el mismo fallback, y lo usan `DashboardView`
  y `CargasPage`. En frío, `cargarJerarquia(slug)` da 404, `jerarquiaDispositivos.ts:79-80` marca
  `plantaNoPermitida` y la vista redirige a la planta activa. Esto se deduce leyendo el código; no se
  reprodujo en el navegador.
- Quién llama a `cargarPlantas()`: `FacturasPage` y `UnifilarPage` (en `onMounted`, si
  `plantas.length === 0`), `ResolverRutaLegadaPage`, `DispositivosView` y `useDeviceDataLoader` (en
  paralelo con el catálogo). Ninguno lo hace **antes** del primer pedido con `plantaId`.
- `facturasStore.cargarHistorico` no descarta respuestas viejas: si se navega A → B y A responde
  último, se muestran las facturas de A con la ruta en B. `jerarquiaDispositivos.cargarJerarquia` ya
  resuelve esto con un contador `_secuencia`: es el patrón de la casa.

**Alcance:**

1. Guard global del router: si la ruta destino requiere sesión, tiene `:plantaId`, ese valor **no**
   es UUID y el catálogo de plantas no se intentó cargar todavía, se espera a `cargarPlantas()` antes
   de entrar. Así, en el primer render, todas las vistas (Dashboard, Cargas, Unifilar, Facturas) ya
   resuelven el slug sin tocar cada una.
2. `dispositivos` store: estado `plantasCargadas`, que pasa a `true` al terminar `cargarPlantas()`,
   tanto si sale bien como si falla. Si falla, no se reintenta en cada navegación.
3. `facturasStore.cargarHistorico`: contador de solicitud (como `_secuencia`). Solo la última
   solicitud escribe `facturas`, `error` y `cargando`.

**Comportamiento que se mantiene a propósito:** un slug que no existe en el catálogo cargado sigue
cayendo al valor crudo. El backend responde 404 y se activa el flujo existente de "planta no
disponible" (CU-3 de `slugs-legibles-en-url.md`). No se inventa un segundo camino para ese caso.

**Fuera de alcance:**

- Descartar respuestas viejas en `unifilarStore.cargarTopologiaReal`. Tiene la misma carrera A → B,
  pero es un problema aparte del slug.
- Resetear `plantasCargadas` al cerrar sesión. Hoy tampoco se resetea `plantas`; hay que revisarlo
  junto con el reset general de stores.
- Quitar el `?? plantaIdRuta` de las páginas: sigue haciendo falta para el caso del slug inexistente.

---

## 2. Dominio & Puertos

Sin dominio puro nuevo. Contratos:

| Pieza                                     | Contrato                                                                                                                                                                                                                                        |
| :---------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dispositivos.plantasCargadas`            | `false` al crear el store; `true` cuando `cargarPlantas()` termina, con o sin error.                                                                                                                                                            |
| Guard `router.beforeEach`                 | Después de los chequeos de sesión y rol. Si `to.meta.requiresAuth` es verdadero, `to.params.plantaId` es un string no vacío, `!esUuid(valor)` y `!plantasCargadas`, hace `await cargarPlantas()`. Nunca bloquea la navegación: devuelve `true`. |
| `facturasStore.cargarHistorico(idPlanta)` | Cada llamada toma un número de solicitud. Tras el `await`, si ya hay una solicitud más nueva, no escribe `facturas` ni `error`, y no apaga `cargando`.                                                                                          |

---

## 3. Casos de Uso & DTOs

Sin cambios de DTO.

- **CU-1:** con sesión, sin catálogo de plantas, se entra a `/plantas/planta-alfa/facturas`. El guard carga las
  plantas y `FacturasPage` monta con `planta-alfa` resuelto al UUID: pide `cargarHistorico(<uuid>)`, nunca con
  `planta-alfa`.
- **CU-2:** `/plantas/<uuid>/…` no espera al catálogo (el UUID ya sirve para el backend).
- **CU-3:** una segunda navegación por slug con el catálogo ya cargado no vuelve a pedir plantas.
- **CU-4:** si `listarPlantas` falla, la navegación sigue. El slug cae crudo y aplica el flujo de 404
  existente. No se queda cargando para siempre.
- **CU-5:** navegar de A a B en Facturas cuando A responde después que B deja las facturas de B.
  Un error tardío de A no pisa el estado de B.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                               | Caso                                                                                                                                                                                  |
| :-- | :------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T1  | `tests/unit/routerSlugPlanta.test.ts` | Con sesión, sin catálogo, `push('/plantas/planta-alfa/facturas')` → `listarPlantas` llamado antes de completar la navegación; `plantaPorSlugOId('planta-alfa')` resuelve al terminar. |
| T2  | idem                                  | `push('/plantas/<uuid>/facturas')` → `listarPlantas` no se llama.                                                                                                                     |
| T3  | idem                                  | Segunda navegación por slug → `listarPlantas` llamado una sola vez en total.                                                                                                          |
| T4  | idem                                  | `listarPlantas` rechaza → la navegación termina en `facturas` y `plantasCargadas === true`.                                                                                           |
| T5  | `tests/unit/facturasStore.test.ts`    | A (lenta) y B (rápida): al resolver A después, `facturas` sigue siendo el de B y `plantaId === B`.                                                                                    |
| T6  | idem                                  | A rechaza después de que B resolvió → `error === null` y `cargando === false`.                                                                                                        |
| T7  | `tests/unit/dispositivos.test.ts`     | `plantasCargadas` pasa a `true` tras `cargarPlantas()` exitoso y tras uno fallido.                                                                                                    |
| T8  | existentes                            | `router.test.ts`, `FacturasPage.spec.ts`, `UnifilarView.spec.ts` y `DashboardView.spec.ts` siguen pasando sin relajarse.                                                              |

---

## 5. Criterios del Gauntlet

- `npm run gauntlet` en verde (pre-push). En el commit: T1–T8, `vue-tsc`, ESLint y el test de
  arquitectura.
- `test_architecture.mjs`: el router (`app/`) puede importar el store de `telemetria`, pero ningún
  `features/` importa otro.
- Ningún test existente se relaja ni se borra.
