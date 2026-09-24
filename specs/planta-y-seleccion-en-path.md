# SPEC: Planta y selección de nodo/dispositivo como parámetros de ruta

> **Documento:** `specs/planta-y-seleccion-en-path.md`
> **Estado:** `aprobado` (2026-09-24, el dueño confirmó D1–D3: "Confirmo y procede"). **Gate de
> despliegue:** no se hace push a `main` hasta que el backend cierre la delegación
> [`docs/delegacion-backend-aislamiento-planta.md`](../docs/delegacion-backend-aislamiento-planta.md)
> (ver §1, "Bloqueante de seguridad").
> **Fecha:** 2026-09-24
> **Módulos:**
>
> - `src/app/router/index.ts`
> - `src/app/router/rutasLegadas.ts` (nuevo)
> - `src/App.vue` (enlaces del menú)
> - `src/app/views/CargasPage.vue`
> - `src/features/telemetria/composables/useSeleccionTelemetria.ts`
> - `src/app/views/ResolverRutaLegadaPage.vue` (nuevo)
> - `src/features/telemetria/composables/useTelemetryDashboard.ts`,
>   `useDeviceDataLoader.ts`, `stores/dispositivos.ts`
> - `src/features/telemetria/views/DashboardView.vue`
> - `src/features/telemetria/views/DispositivosView.vue`
> - `src/features/unifilar/views/UnifilarView.vue`
> - `docs/parametros-url.md`

---

## 1. Objetivo y Contexto

**Objetivo:** que la URL identifique el recurso que se está viendo de forma completa y sin
ambigüedad: la **planta** y, dentro de ella, el **nodo** o el **dispositivo** pasan a ser parámetros
de ruta (segmentos del path). Lo que modifica la vista de ese recurso (`periodo`, `conta`,
`visualizacion`) sigue en la query. Criterio (RFC 3986 §3.3–3.4): el path identifica un recurso
jerárquico; la query lo filtra o modifica.

**Certezas (verificadas 2026-09-24):**

- **La planta hoy no está en la URL.** El Dashboard usa `jerarquia.plantaId`
  (`stores/jerarquiaDispositivos.ts:58`), que sale de `GET /api/v1/planta/unifilar` sin id, o sea
  de la "planta activa" que resuelve el backend: `listar_plantas(org)[0]`
  (`datamaq-telemetry/src/application/use_cases/gestionar_planta_estructura.py:30-40`).
  `DispositivosView.vue:19` tiene un selector de planta que es un `ref` local y se pierde al recargar.
- **Multi-planta es real.** `superadmin` e `invitado_global` (el acceso demo) ven todas las plantas
  de todas las organizaciones (`datamaq-telemetry/src/domain/auth/services.py:70-90`), y un usuario
  común ve todas las de su organización. Un enlace `/?nodo=X` hoy depende de cuál sea la planta
  activa de quien lo abre: puede mostrar otra planta o fallar.
- **Un nodo solo existe dentro de una planta:** toda la API de nodos es
  `/api/v1/plantas/{planta_id}/unifilar/nodos/{nodo_id}/…` (`core/services/telemetry.ts:103-137`).
- **Un dispositivo se identifica globalmente:** las rutas de telemetría son
  `/api/v1/telemetria/*/{deviceId}` sin planta, y `Dispositivo.planta_id` viene en el catálogo
  (`core/schemas/dispositivo.ts:9`). Por eso un enlace viejo `?dispositivo=X` se puede traducir a la
  ruta nueva **con la planta correcta**, sin depender de la planta activa.
- **La selección vive hoy en la query** y la escribe una sola pieza, `useSeleccionTelemetria`
  (`?dispositivo=`, alias `?dispositivos=`, `?nodo=`, siempre con `router.replace`), que usan
  `DashboardView.vue:58-63` y `CargasPage.vue:16-17`. Como la query permite el estado inválido
  "nodo y dispositivo a la vez", el composable tiene una regla defensiva (gana `nodo`) y un `watch`
  de normalización (`useSeleccionTelemetria.ts:43-74`). `UnifilarView.vue:28-48` maneja su propio
  `?nodo=` aparte.
- **Los enlaces son un contrato público:** `docs/parametros-url.md` exige conservar los nombres
  anteriores como alias. Hay un enlace externo verificado:
  `www-datamaq/data/content/home_sections.yaml:106` → `https://app.datamaq.com.ar/?guest=true`.
  `guest`/`demo`/`invitado` no cambian.
- El menú (`App.vue:51-55`) enlaza `/`, `/cargas` y `/unifilar` sin planta.
- La API no cambia: el cambio es **solo de frontend**, salvo el bloqueante de seguridad que sigue.

**Bloqueante de seguridad (backend, verificado leyendo `datamaq-telemetry` en `d98a80a`):**
`GET /api/v1/plantas/{planta_id}/unifilar`, `/areas` y `/layout` (`planta_estructura_router.py`)
**no reciben la organización del usuario**, y `_resolver_planta` devuelve cualquier planta por id
sin verificar a quién pertenece. Tampoco `GET /planta/unifilar?planta_id=` la verifica: el
`organizacion_id` se ignora cuando llega un id. Es un control de acceso roto (IDOR, OWASP A01): un
usuario autenticado de la organización A que conozca el id de una planta de B puede leer su
topología y sus áreas. El hueco existe hoy, pero esta spec lo pone a un clic, porque el id de la
planta queda visible y editable en la barra de direcciones. **No se despliega esta spec hasta
cerrarlo** (delegación en `docs/delegacion-backend-aislamiento-planta.md`). Ocultarlo en el
frontend no es una mitigación.

**Fuera de alcance:** `/dispositivos`, `/maquinas`, `/perfil`, `/suscripcion`, `/soporte`
(sin planta por ahora); selector visible de planta en el Dashboard (la planta se cambia desde
`DispositivosView` o por enlace); cambios de API.

---

## 2. Dominio & Puertos

### 2.1. Rutas nuevas

| Nombre                  | Path                                                    | Query que conserva                  |
| :---------------------- | :------------------------------------------------------ | :---------------------------------- |
| `planta`                | `/plantas/:plantaId`                                    | — (resuelve el default y redirige)  |
| `dashboard-dispositivo` | `/plantas/:plantaId/dispositivos/:dispositivoId`        | `periodo`, `conta`, `visualizacion` |
| `dashboard-nodo`        | `/plantas/:plantaId/nodos/:nodoId`                      | `periodo`, `conta`, `visualizacion` |
| `cargas`                | `/plantas/:plantaId/dispositivos/:dispositivoId/cargas` | —                                   |
| `unifilar`              | `/plantas/:plantaId/unifilar`                           | `nodo` (resaltado en el diagrama)   |

`dashboard-dispositivo` y `dashboard-nodo` usan el mismo componente (`DashboardView`): no hay un
`:id` único para nodo o dispositivo, porque son recursos de tipo distinto. La exclusión mutua queda
garantizada por la estructura, así que la regla "gana `nodo`" y su `watch` desaparecen.

En `/unifilar`, `nodo` se queda en la query: el recurso es el diagrama y el nodo es solo lo
resaltado.

### 2.2. Rutas legadas (alias, redirección con `replace`)

Función pura `resolverRutaLegada(to, ctx)` en `app/router/rutasLegadas.ts`, con
`ctx = { catalogo: Dispositivo[], plantaActivaId: string | null }`:

| Entrada                                 | Destino                                                  |
| :-------------------------------------- | :------------------------------------------------------- |
| `/?dispositivo=X` (o `?dispositivos=X`) | `/plantas/<X.planta_id>/dispositivos/X`                  |
| `/?nodo=Y` (con o sin `dispositivo`)    | `/plantas/<activa>/nodos/Y` (gana `nodo`, igual que hoy) |
| `/` sin selección                       | `/plantas/<activa>` → default                            |
| `/cargas?dispositivo=X`                 | `/plantas/<X.planta_id>/dispositivos/X/cargas`           |
| `/cargas` sin selección                 | `/plantas/<activa>/dispositivos/<default>/cargas`        |
| `/unifilar?nodo=Y`, `/layout`           | `/plantas/<activa>/unifilar?nodo=Y`                      |

`periodo`, `conta` y `visualizacion` se conservan en todos los casos. Si `X` no está en el
catálogo, se trata como "sin selección" (mismo criterio que hoy: fallback silencioso al default).

### 2.3. Canonicalización dentro de las rutas nuevas

- **`plantaId` inexistente o no permitido** (el backend responde 404/403): redirige a
  `/plantas/<activa>` con `replace`.
- **Dispositivo de otra planta** (`/plantas/A/dispositivos/X` con `X.planta_id = B`): redirige a
  `/plantas/B/dispositivos/X` con `replace`. La URL canónica es la de la planta real del medidor.
- **Dispositivo desconocido:** redirige al default de la planta con `replace`.
- **Default de la planta:** el primer dispositivo del catálogo de esa planta
  (`cargarCatalogo(plantaId)`), igual que hoy `catalogo[0]`.

### 2.4. Decisiones confirmadas por el dueño (2026-09-24)

| #   | Decisión                                                       | Decisión                                                                                                                                                                     |
| :-- | :------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | ¿Cambiar de dispositivo, nodo o planta usa `push` o `replace`? | **`push`**: es navegar a otro recurso, y ◀ del navegador vuelve al equipo anterior. Redirecciones, defaults y `periodo`/`conta` siguen con `replace`. Hoy es todo `replace`. |
| D2  | Nombre del segmento de planta                                  | `plantas` (plural, igual que la API `/api/v1/plantas/{id}`).                                                                                                                 |
| D3  | ¿El menú mantiene la planta actual?                            | Sí: "Unifilar" estando en la planta B lleva a `/plantas/B/unifilar`. Sin planta en la ruta actual, va a la ruta legada, que resuelve la activa.                              |

### 2.5. Composables

- **`usePlantaRuta()`** (`features/telemetria/composables`) → `{ plantaId: ComputedRef<string | null> }`
  desde `route.params.plantaId`. `DashboardView`, `CargasPage` y `UnifilarView` pasan ese id a
  `jerarquia.cargarJerarquia(plantaId)`, `dispositivos.cargarCatalogo(plantaId)` y
  `unifilarStore.cargarTopologiaReal(plantaId)`, y recargan con un `watch` cuando cambia la planta.
  `jerarquia.plantaId` deja de ser la fuente de la planta del Dashboard.
- **`useSeleccionTelemetria()`** conserva su interfaz pública (`dispositivoSeleccionadoId`,
  `nodoSeleccionadoId`, `seleccionarDispositivo`, `seleccionarNodo`), así que los consumidores casi
  no cambian. Por dentro:
  - lee `route.params` en vez de `route.query`;
  - `seleccionar*` navegan por nombre a `dashboard-dispositivo`/`dashboard-nodo` (o a `cargas` si la
    ruta actual es `cargas`), con la planta actual y la query de vista conservada;
  - se elimina el `watch` de exclusión mutua y el alias `dispositivos`, que pasan a
    `rutasLegadas.ts`.
- Vue Router **reutiliza** la instancia del componente cuando solo cambian los params: todo lo que
  hoy observa `route.query.dispositivo`/`nodo` tiene que observar los params. Esto ya se cumple si
  todos pasan por `useSeleccionTelemetria`.

### 2.6. Guarda del router

`beforeEach` en `app/router/index.ts` (la capa `app` puede importar `features`): para las rutas
legadas y para `planta`, espera a que estén el catálogo y la planta activa (la misma llamada
`obtenerNodosUnifilar()` que ya usa la jerarquía) y devuelve el destino de `resolverRutaLegada`.
El orden respecto de la guarda actual es: invitado → autenticación → rol → rutas legadas.

---

## 3. Casos de Uso & DTOs

- **CU-1 Enlace nuevo:** `/plantas/p1/dispositivos/d1?periodo=8h&conta=2026-09-20T14:00:00Z` abre `d1`
  de `p1` en esa ventana, sin importar cuál sea la planta activa de quien lo abre.
- **CU-2 Enlace viejo:** `/?dispositivo=d1&periodo=8h` → `/plantas/<d1.planta_id>/dispositivos/d1?periodo=8h`
  (`replace`, sin entrada extra en el historial).
- **CU-3 Enlace viejo con nodo y dispositivo:** `/?nodo=n1&dispositivo=d1` → `/plantas/<activa>/nodos/n1`.
- **CU-4 Elegir en el selector:** de dispositivo a nodo o al revés cambia la ruta (D1), conserva
  `periodo`/`conta` y ◀ vuelve a la selección anterior.
- **CU-5 Abrir un medidor desde `/dispositivos`:** navega a la ruta de ese medidor en su propia
  planta (`planta_id` del catálogo). El selector de planta de esa vista solo filtra la tabla (ver §6).
- **CU-6 Planta ajena o inexistente:** si el backend responde 404/403 → `/plantas/<activa>`, sin
  mostrar datos. Depende de la delegación de seguridad.
- **CU-7 Invitado:** `/?guest=true` sigue entrando como invitado y termina en `/plantas/<activa>/…`.
- **CU-8 Menú:** en `/plantas/B/…`, "Cargas" y "Unifilar" llevan a rutas de la planta B (D3).

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                     | Caso                                                                                                                                 |
| :-- | :------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------- |
| T1  | `tests/unit/rutasLegadas.test.ts`           | `/?dispositivo=d1&periodo=8h` → planta de `d1` y conserva `periodo`; el alias `dispositivos` también funciona.                       |
| T2  | idem                                        | `/?nodo=n1&dispositivo=d1` → `nodos/n1` en la planta activa, sin `dispositivo`.                                                      |
| T3  | idem                                        | `/` sin selección → `/plantas/<activa>`; `/cargas?dispositivo=d1` → `…/dispositivos/d1/cargas`; `/unifilar?nodo=n1` y `/layout`.     |
| T4  | idem                                        | Dispositivo que no está en el catálogo → trato de "sin selección"; sin planta activa (`null`) → no redirige a una ruta rota.         |
| T5  | `tests/unit/useSeleccionTelemetria.test.ts` | Lee los ids desde `params`; `seleccionarNodo` navega a `dashboard-nodo` con la misma planta y conserva `periodo`/`conta` (según D1). |
| T6  | idem                                        | En la ruta `cargas`, `seleccionarDispositivo` se queda en `cargas`.                                                                  |
| T7  | `tests/component/DashboardView.spec.ts`     | Con `plantaId=p1` pide jerarquía y catálogo de `p1`; al cambiar a `p2` en la misma instancia, recarga los dos.                       |
| T8  | idem                                        | Dispositivo de otra planta → `replace` a la planta real; dispositivo desconocido → default de la planta.                             |
| T9  | `tests/component/CargasPage.spec.ts`        | Toma el dispositivo del path; ya no escribe `?dispositivo=`.                                                                         |
| T10 | `tests/component/UnifilarView.spec.ts`      | Carga la topología de `:plantaId`; `?nodo=` sigue funcionando.                                                                       |
| T11 | `tests/component/App.spec.ts`               | En `/plantas/B/…` los enlaces del menú llevan `B` (D3).                                                                              |
| T12 | `tests/unit/index.test.ts` (router)         | El invitado (`?guest=true`) sigue funcionando; `/plantas/x` con 404 del backend → planta activa.                                     |

Los tests existentes que usan `?dispositivo=`/`?nodo=` se **migran** a la ruta nueva, o se
convierten en casos de alias si prueban un enlace viejo. No se borran para ocultar un fallo.

---

## 5. Criterios del Gauntlet

- `npm run gauntlet` en verde, incluida la regla FSD: `rutasLegadas.ts` vive en `app/router`, que
  sí puede importar `features`; `usePlantaRuta` y `useSeleccionTelemetria` viven en
  `features/telemetria` y no importan otras features.
- `docs/parametros-url.md` actualizado: tabla de rutas, tabla de alias legados y la advertencia de
  contrato. Entrada en `CHANGELOG.md`.
- **Gate de despliegue:** no se hace push a `main` (que despliega) hasta que el backend confirme la
  delegación de aislamiento por planta (CU-6 verificado contra el backend real con una planta de
  otra organización → 404/403).

---

## 6. Ajustes durante la implementación (2026-09-24)

Cambios respecto de §2–§3, decididos al leer el código. Ninguno cambia D1–D3 ni el contrato de URL
de §2.1–§2.2.

- **Sin `usePlantaRuta`:** `features/unifilar` no puede importar un composable de
  `features/telemetria` (regla FSD). `useSeleccionTelemetria` expone `plantaId` para Dashboard y
  Cargas, y `UnifilarView` lee `route.params.plantaId` directamente.
- **Página de entrada en vez de guarda (§2.6):** las rutas `/`, `/cargas` y `/unifilar` montan
  `ResolverRutaLegadaPage`, que carga la planta activa (y el catálogo de la organización solo si hay
  `?dispositivo=`) y redirige con `replace`. No bloquea la navegación con llamadas de red en
  `beforeEach`, se puede probar como componente y muestra estados de error (con reintento) y de
  "sin plantas". `/` conserva el nombre `dashboard`: las redirecciones de la guarda (invitado, login,
  rol) siguen funcionando sin cambios.
- **`/plantas/:plantaId` y `/plantas/:plantaId/cargas`** montan la vista real, que completa el
  default con `replace`. La página de entrada no necesita calcular el primer medidor.
- **Dispositivo de otra planta (§2.3):** dentro de las rutas nuevas, un medidor que no está en el
  catálogo de la planta cae al default de esa planta. La corrección hacia la planta real del medidor
  se hace solo para los enlaces viejos, que se resuelven contra el catálogo de toda la organización.
  Hacerlo también dentro de las rutas nuevas requería un `GET /dispositivos/{id}` asíncrono en la
  reconciliación, con más superficie de carreras que beneficio.
- **`dispositivos.plantaCatalogo`:** el store registra con qué planta se pidió el catálogo. Dashboard
  y Cargas no reconcilian la selección contra el catálogo de otra planta mientras se carga el nuevo;
  sin esto, un catálogo viejo haría "corregir" la URL al medidor de la planta anterior.
- **Menú (D3):** como las rutas con planta no se anidan, el enlace activo se calcula por nombre de
  ruta (con `aria-current="page"`) en vez de `active-class`. El badge de planta del encabezado
  muestra la planta de la ruta.
- **E2E:** `tests/e2e/responsive.spec.ts` prueba el Dashboard en su ruta canónica
  (`/plantas/planta-1/dispositivos/dev-1`), porque `/` ahora es la página de entrada.
- **CU-6 (planta ajena), agregado después de la respuesta del backend:** la primera versión
  (`c3311cd`) trataba cualquier 404 de la jerarquía como "sin plantas configuradas", así que una
  planta ajena mostraba ese estado vacío en vez de redirigir (T12 quedó sin implementar). Ahora los
  stores de jerarquía y de unifilar marcan `plantaNoPermitida` cuando se pidió una planta concreta y
  el backend respondió 404, y Dashboard, Cargas y Unifilar reemplazan la URL por su entrada
  (`useSeleccionTelemetria.irAPlantaActiva`, y `UnifilarView` directo por la regla FSD).
- **Planta activa:** el backend unificó su definición (`250cae5`): `GET /api/v1/planta/unifilar` sin
  id devuelve la misma planta que `planta_activa_id` de `/auth/me`. La página de entrada sigue
  usando esa llamada (ya la necesita la jerarquía), sin pedir `/auth/me` aparte.
- **Pendiente fuera de alcance:** el selector de planta de `/dispositivos` se alimenta de
  `GET /api/v1/plantas`, que filtra solo por organización y no por asignaciones
  (`user_facility_access`). Según el backend, debería usar `plantas` de `/auth/me`.

## 7. Propuesta pendiente de aprobación (2026-09-24): feedback antes del redirect de CU-6

**Estado:** propuesta, no implementada. Requiere confirmación del dueño antes de tocar `src/`.

**Contexto:** al probar CU-6 en el navegador contra el backend real (`./run.sh prod`), el redirect
de `plantaId`/`dispositivoId` ajeno o inexistente hacia `/plantas/<activa>` es instantáneo y
silencioso — sin ningún mensaje. Es seguro (ver más abajo) pero el usuario legítimo que entra por un
enlace viejo compartido por otro no tiene forma de saber por qué la URL cambió sola.

**Por qué el 404 en sí ya es correcto y no cambia:** devolver 404 en vez de 403 para "no existe" y
"es de otra organización" evita que la respuesta filtre si la planta existe (aislamiento
multi-tenant, alineado con guías OWASP de control de acceso). Esto ya está implementado en el
backend (`resolver_planta_permitida`) y no se toca.

**Cambio propuesto (solo frontend, sin tocar el backend ni el contrato de API):**

- En el mismo punto donde hoy se llama `irAPlantaActiva` (y el equivalente directo de
  `UnifilarView.vue`) al detectar `plantaNoPermitida`, mostrar un toast genérico antes de
  redirigir — ej. "Esta planta no está disponible, te llevamos a tu planta activa" — y esperar un
  delay corto (propuesta: 800ms–1000ms) antes del `replace`.
- El mensaje debe seguir siendo genérico: nunca distinguir "no existe" de "es de otra
  organización", para no perder la propiedad de aislamiento que ya da el 404.
- Sin cambios en `useSeleccionTelemetria.irAPlantaActiva` más allá de envolver el redirect; sin
  cambios de rutas, DTOs ni contrato.

**Módulos que tocaría (a confirmar en la sección 2 si se aprueba):**
`useSeleccionTelemetria.ts`, `UnifilarView.vue`, y el componente de toast/notificación que ya use
el resto de la SPA (a identificar).

**Pregunta para el dueño:** ¿aprobás incorporar este toast + delay, o el redirect instantáneo actual
es preferible (menos intrusivo, ya funciona)? Si se aprueba, se completa la sección 2 (Dominio &
Puertos) y 3 (Casos de Uso) para este cambio antes de implementar, según la convención del repo.
