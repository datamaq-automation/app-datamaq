# Spec: Slugs legibles en la URL de la SPA (planta)

**Estado:** terminada

> **Estado al escribirla:** implementada en `app-datamaq` (gauntlet verde) · **Fecha:** 2026-09-24 (decisión:
> 2026-09-25) · **Dueño:** Agustín Bustos
> **Decisiones aplicables:** `decisions/2026-09-25_slugs-legibles-url-planta-dispositivo.md` (repo padre)
> **Repos afectados:** `app-datamaq`, `datamaq-telemetry`

## Contexto cruzado (certezas verificadas, copiado del padre)

- La ruta `/plantas/:plantaId/dispositivos/:dispositivoId` (`decisions/2026-09-24_planta-y-seleccion-en-path.md` (repo padre), commit `c3311cd`) usa el UUID completo de planta y de dispositivo.
- El nodo usa un id legible en la URL (`nodo-planta-alfa-tgbt-abajo`), pero **no es una resolución
  slug↔UUID**: `obtenerNodosUnifilar` (`core/services/telemetry.ts`) devuelve ese id directamente
  desde el backend como identificador único del nodo — no hay UUID interno de nodo que resolver.
  El patrón de esta spec (slug legible en la URL, UUID como identificador interno real) es nuevo
  para la SPA, no una reutilización literal del código de nodo.
- Decisión del padre: **solo planta** tiene slug (`nombre` normalizado), **único por organización**
  (no global), fijo al crearse, expuesto como campo `slug` en `GET /api/v1/plantas`. Dispositivo
  sigue con UUID completo.

## Decisión de diseño (esta sesión)

**Dónde se resuelve slug ↔ UUID:** en el store existente `useDispositivosStore`, que ya carga
`plantas: Planta[]` vía `cargarPlantas()`. Se agrega el campo `slug` al `PlantaSchema`/`Planta` y
dos getters de resolución (`plantaPorSlugOId`). No se crea un store ni composable nuevo.

**Por qué no alcanza con buscar en `plantas` a secas:** el slug es único **por organización**, no
global. Hoy `useDispositivosStore.plantas` puede contener plantas de más de una organización
cuando el usuario es `superadmin` (ver `SelectorPlanta.vue`, agregado en `3407910`, y
`listarPlantas(organizacionId?)` que admite filtrar). Mientras el catálogo cargado no esté acotado
a una sola organización, dos plantas de orgs distintas podrían compartir slug y la resolución sería
ambigua.

**Regla adoptada:** la resolución slug→UUID busca por _slug exacto_ en `dispositivosStore.plantas`
tal como está cargado hoy (coincide con el catálogo visible del usuario). Si hay colisión (dos
plantas con el mismo slug en el catálogo cargado — solo posible para superadmin viendo >1 org), se
prioriza la que coincide también con `jerarquia.organizacionId` activa si existe esa señal;
si no hay forma de desambiguar, se toma la primera coincidencia y se loguea
`plantas:slug_ambiguo` (nunca lanza ni bloquea la navegación). Es un caso extremo (multi-org +
mismo slug) que no bloquea esta iniciativa; si se vuelve un problema real se resuelve pidiendo al
backend que filtre por organización activa antes de cargar el catálogo.

**Todo lo interno sigue en UUID:** `plantaId` que consumen `useTelemetryDashboard`,
`jerarquia.cargarJerarquia`, `obtenerNodosUnifilar`, etc. sigue siendo el UUID real — igual que hoy.
Lo único que cambia es qué segmento de _path_ se genera al navegar y qué se acepta al leer la ruta.

## 2. Dominio & Puertos

- **`Planta.slug: string`** — nuevo campo en `PlantaSchema` (`core/schemas/planta.ts`) y tipo
  `Planta`. Viene del backend; no se deriva en el frontend (evita duplicar la normalización que ya
  fija la decisión del padre en `datamaq-telemetry`).
- **Puerto de resolución (`stores/dispositivos.ts`):**
  - `esUuid(valor: string): boolean` — helper puro para distinguir slug de UUID en la URL (regex
    UUID v4/v1 estándar), reutilizable por `rutasLegadas.ts` y `useSeleccionTelemetria.ts`.
  - `plantaPorSlugOId(valor: string): Planta | null` getter — busca por `slug` si `valor` no es
    UUID, por `id` si lo es. No hace red: opera sobre `state.plantas` ya cargado.
- **`useSeleccionTelemetria`** deja de asumir que `route.params.plantaId` es el UUID a usar en la
  API: expone `plantaIdReal` (UUID resuelto, para pasar a los composables de datos) además de
  `plantaId` (el param crudo de la ruta, para lo que ya lo usaba — ej. comparar si cambió). Los
  componentes que hoy hacen `plantaId.value` para llamar al backend (`DashboardView.vue` línea 44,
  50, 78) pasan a usar `plantaIdReal.value`.
- **Navegación (`navegar` dentro de `useSeleccionTelemetria`):** al construir `params.plantaId`
  usa el **slug** de la planta activa si existe (`plantaActiva.value?.slug ?? plantaId.value`),
  para que los links que genera la SPA (menú, selector de planta, "Cargas"/"Unifilar") ya salgan
  con slug. Los UUID en la URL siguen funcionando porque la resolución de lectura acepta ambos.

## 3. Casos de Uso & DTOs

**DTO:** `PlantaSchema` agrega `slug: z.string()`. Sin campo opcional: el backend siempre lo manda
(decisión del padre — se fija al crear la planta), así que no hace falta un fallback de
"planta sin slug" en tiempo de ejecución. Si el backend lo omite en algún ambiente viejo,
`parsearLista` ya falla explícito (no hay `.optional()` que enmascare el contrato roto).

**CU-1 — Navegar por slug:** usuario entra a `/plantas/planta-alfa-norte/dispositivos/<uuid>`.
`DashboardView`/`useSeleccionTelemetria` resuelve `planta-alfa-norte` → UUID vía
`dispositivosStore.plantaPorSlugOId`, usa el UUID para pedir datos al backend. Si el catálogo de
plantas todavía no cargó (primer render), se espera a `cargarPlantas()` antes de resolver — mismo
patrón que ya usa `jerarquia.cargarJerarquia` como guardia de carga.

**CU-2 — UUID sigue funcionando (alias):** `/plantas/<uuid>/...` resuelve directo por `id`, sin
pasar por slug. Cubre enlaces ya compartidos (soporte, docs) — no se puede romper.

**CU-3 — Slug o UUID que no existe en el catálogo del usuario:** mismo comportamiento que hoy tiene
un `plantaId` ajeno — el backend responde 404 `planta_no_encontrada` al pedir datos con el UUID
irresuelto, y dispara `irAPlantaActiva()` (aviso + redirect a la entrada). Si el valor de la URL no
resuelve a ninguna planta del catálogo local _antes_ de pegarle al backend (typo evidente), se deja
que ese mismo camino de 404 lo resuelva — no se agrega una rama de "slug inválido" nueva, para no
duplicar la lógica de aislamiento que ya certificó `planta-y-seleccion-en-path.md`.

**CU-4 — Rutas legadas (`rutasLegadas.ts`):** `resolverRutaLegada` ya usa
`ctx.plantaActivaId` (que viene de `jerarquia.plantaId`, un UUID) para construir
`params: { plantaId: activa }`. Se cambia esa construcción para usar el slug de la planta activa
si `dispositivosStore.plantaPorSlugOId(activa)?.slug` existe; si el catálogo de plantas no está
cargado en ese momento (la página de entrada hoy solo carga `jerarquia`, no siempre `dispositivos`),
cae al UUID — sigue siendo válido por CU-2, solo menos lindo en ese primer render puntual.

## 4. Matriz de Pruebas (RED Suite)

| #   | Caso                                                      | Entrada                                                                                         | Esperado                                                                                                               |
| --- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| T1  | Navegar con slug válido                                   | `/plantas/planta-alfa-norte` con `plantas` cargado con `{id: uuid1, slug: 'planta-alfa-norte'}` | `plantaIdReal` resuelve a `uuid1`; llamadas a API usan `uuid1`                                                         |
| T2  | Navegar con UUID (alias)                                  | `/plantas/<uuid1>`                                                                              | `plantaIdReal` = `uuid1` sin pasar por slug                                                                            |
| T3  | `esUuid` distingue formatos                               | `'planta-alfa-norte'` vs `'00000000-0000-...'`                                                  | `false` / `true`                                                                                                       |
| T4  | Slug no encontrado en catálogo                            | `/plantas/no-existe`                                                                            | no lanza; `plantaIdReal` es `null`/el valor crudo; el flujo de datos dispara el 404 existente (no una excepción nueva) |
| T5  | `navegar()` genera slug en la URL                         | planta activa con `slug: 'planta-alfa-norte'`, seleccionar dispositivo                          | `router.push` recibe `params.plantaId === 'planta-alfa-norte'`, no el UUID                                             |
| T6  | `navegar()` sin slug (catálogo no cargado)                | planta activa sin entrada en `plantas`                                                          | cae a UUID, no rompe                                                                                                   |
| T7  | Colisión de slug multi-org (superadmin)                   | `plantas` con dos entradas `slug: 'planta-a'` de organizaciones distintas                       | resuelve a una sin lanzar; loguea `plantas:slug_ambiguo`                                                               |
| T8  | `resolverRutaLegada` con planta activa                    | `?dispositivo=` viejo, planta activa con slug                                                   | `params.plantaId` es el slug si el catálogo de plantas está cargado, UUID si no                                        |
| T9  | Selector de planta (`SelectorPlanta.vue`) navega con slug | elegir planta en el `<select>`                                                                  | la URL resultante usa el slug de la planta elegida                                                                     |

Tests en `useSeleccionTelemetria.test.ts` (nuevo o existente), `rutasLegadas.test.ts` (agregar
casos a los existentes), `dispositivos.store.test.ts` (nuevo, para `plantaPorSlugOId`/`esUuid`).

## 5. Criterios del Gauntlet

- `npm run test:unit` verde, incluyendo los tests nuevos de T1–T9.
- `npm run type-check` — `Planta.slug` no opcional no debe romper otros consumidores de
  `PlantaSchema`/`Planta` en el repo (revisar antes de sacar el `.optional()`).
- `test_architecture.mjs` verde — la resolución vive en `stores/dispositivos.ts`
  (`features/telemetria/stores/`), no se filtra lógica de slug a `shared/`/`core/` ni a otra
  feature.
- `prettier --check .`.
- Verificación manual en navegador (no reemplaza los tests, pero antes de PR):
  - Navegar a `/plantas/<slug-real>` contra el backend real funciona.
  - Navegar a `/plantas/<uuid-real>` (alias) sigue funcionando.
  - El selector de planta del Header y el menú (Cargas/Unifilar) generan URLs con slug.
  - Un enlace viejo (`/?dispositivo=<uuid>`) sigue resolviendo a la planta correcta con slug en el
    redirect.
- Actualizar `docs/parametros-url.md`: agregar una fila/nota indicando que `:plantaId` acepta slug
  o UUID (alias permanente), citando esta spec.
- **Bloqueado por:** el backend debe exponer `slug` en `GET /api/v1/plantas` antes de poder
  implementar (spec hermana en `datamaq-telemetry`, hoy en su historial de git, commit `dd528c9f`, bloque no
  cerrado al momento de escribir esto). No commitear el cambio de `PlantaSchema` sin verificar que
  el backend ya lo manda, o `parsearLista` romperá el catálogo en producción.
