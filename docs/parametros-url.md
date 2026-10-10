# Parámetros de URL de la SPA

Estado de la vista que vive en la URL de `app.datamaq.com.ar`, para que un enlace abra exactamente
esa vista (deep linking) y recargar la página no la pierda. **No** son parámetros de la API: esos
están en [`contratos-api.md`](./contratos-api.md).

> [!WARNING]
> Estas rutas y nombres forman un contrato con quien recibe un enlace (clientes, consultoría).
> Renombrar o cambiar el formato de uno rompe los enlaces ya compartidos: hacerlo con una spec y
> manteniendo la forma anterior como alias (ver "Enlaces anteriores").

Criterio: el **path** identifica el recurso (planta, y dentro de ella un medidor o un nodo); la
**query** modifica cómo se ve (ventana temporal, modo del selector). Spec:
[`specs/planta-y-seleccion-en-path.md`](../specs/planta-y-seleccion-en-path.md).

## Rutas

| Ruta                                                    | Vista                                                             | Código                                        |
| :------------------------------------------------------ | :---------------------------------------------------------------- | :-------------------------------------------- |
| `/plantas/:plantaId/dispositivos/:dispositivoId`        | Dashboard de un medidor                                           | `features/telemetria/views/DashboardView.vue` |
| `/plantas/:plantaId/nodos/:nodoId`                      | Dashboard de un nodo (modo agregado)                              | idem                                          |
| `/plantas/:plantaId`                                    | Dashboard sin selección → primer medidor de la planta (`replace`) | idem                                          |
| `/plantas/:plantaId/dispositivos/:dispositivoId/cargas` | Cargas de un medidor                                              | `app/views/CargasPage.vue`                    |
| `/plantas/:plantaId/cargas`                             | Cargas sin selección → primer medidor (`replace`)                 | idem                                          |
| `/plantas/:plantaId/unifilar`                           | Diagrama unifilar                                                 | `features/unifilar/views/UnifilarView.vue`    |
| `/plantas/:plantaId/aprendizaje`                        | Curso de onboarding económico (C1–C6, sin parámetros de vista)    | `app/views/AprendizajePage.vue`               |

La selección la leen y escriben `features/telemetria/composables/useSeleccionTelemetria.ts`
(Dashboard y Cargas) y `UnifilarView.vue` (planta del unifilar).

`:plantaId` acepta el **slug** de la planta (`upp-gaarin`) o su **UUID** (alias permanente que
nunca deja de resolver) — ver `specs/slugs-legibles-en-url.md`. La SPA genera enlaces nuevos con
slug cuando ya resolvió la planta contra el catálogo (`useDispositivosStore.plantaPorSlugOId`);
sin catálogo cargado, cae al UUID sin romper la navegación.

Reglas:

- Elegir otro medidor o nodo es navegar a otro recurso: usa `router.push`, y ◀ del navegador
  vuelve al anterior. Completar un default o corregir una selección inválida usa `replace`.
- Una planta ajena o inexistente (el backend responde 404 `planta_no_encontrada`) reemplaza la URL
  por la entrada de la vista (`/`, `/cargas` o `/unifilar`), que resuelve la planta activa: no se
  muestra un estado vacío ni un error.
- Un medidor que no está en el catálogo de la planta de la ruta cae al primer medidor de esa
  planta (`replace`, sin error).
- La query de vista (`periodo`, `conta`, `visualizacion`) se conserva al cambiar de medidor o nodo.
- El menú mantiene la planta actual: en `/plantas/B/…`, "Cargas" y "Unifilar" van a la planta B.

## Query de vista del Dashboard

| Parámetro       | Valores                                                                              | Si falta                | Código                                                                              |
| :-------------- | :----------------------------------------------------------------------------------- | :---------------------- | :---------------------------------------------------------------------------------- |
| `periodo`       | `1h`, `8h`, `24h`, `7d`: ancho de la ventana del gráfico de potencia                 | `24h` (no se escribe)   | `features/telemetria/composables/useVentanaTemporalUrl.ts`, `dominio/ventanaUrl.ts` |
| `conta`         | ISO 8601 UTC sin milisegundos (`2026-09-20T14:00:00Z`): instante final de la ventana | en vivo (no se escribe) | idem                                                                                |
| `visualizacion` | `texto` \| `grafico`                                                                 | `grafico`               | `features/telemetria/composables/useSeleccionVisualizacion.ts`                      |

- `periodo` desconocido, `conta` que no se puede interpretar o futura, o un parámetro repetido →
  vuelve al valor por defecto sin error y se limpia la URL.
- `periodo` y `conta` se escriben con `replace`: ◀ ▶ del gráfico no llenan el historial.
  `visualizacion` usa `push`.
- En la API, el mismo concepto que `periodo` + `conta` se llama `hours` + `hasta`.

Ejemplo: `/plantas/p1/dispositivos/d1?periodo=8h&conta=2026-09-20T14:00:00Z` abre el medidor `d1`
de la planta `p1` en las 8 h que terminan el 20/09 a las 14:00 UTC (11:00 en Argentina).

## Query del Unifilar

| Parámetro | Valores                              | Código                                     |
| :-------- | :----------------------------------- | :----------------------------------------- |
| `nodo`    | id del nodo resaltado en el diagrama | `features/unifilar/views/UnifilarView.vue` |

## Query de Facturas

| Parámetro | Valores                                                  | Código                                                       |
| :-------- | :------------------------------------------------------- | :----------------------------------------------------------- |
| `factura` | `YYYY-MM`: período cuya factura se muestra en el detalle | `features/facturas/composables/useFacturaSeleccionadaUrl.ts` |

- No se llama `periodo` porque en el Dashboard `periodo` es el ancho de la ventana (`1h`, `8h`…).
- Abrir el detalle usa `push`: ◀ del navegador lo cierra. ◀ ▶ del panel y ✕ usan `replace`.
- Si el valor está mal formado o no corresponde a ninguna factura de la planta (por ejemplo, un mes
  s/f), se limpia de la URL cuando termina de cargar el histórico, sin mostrar un error.

## Enlaces anteriores (alias)

Las entradas sin planta averiguan la planta y redirigen con `replace` a la ruta nueva,
conservando `periodo`, `conta` y `visualizacion` (`app/router/rutasLegadas.ts`,
`app/views/ResolverRutaLegadaPage.vue`):

| Enlace anterior                         | Destino                                            |
| :-------------------------------------- | :------------------------------------------------- |
| `/?dispositivo=X` (o `?dispositivos=X`) | `/plantas/<planta de X>/dispositivos/X`            |
| `/?nodo=Y` (con o sin `dispositivo`)    | `/plantas/<planta activa>/nodos/Y` (gana `nodo`)   |
| `/`                                     | `/plantas/<planta activa>` → primer medidor        |
| `/cargas?dispositivo=X`                 | `/plantas/<planta de X>/dispositivos/X/cargas`     |
| `/cargas`                               | `/plantas/<planta activa>/cargas` → primer medidor |
| `/unifilar?nodo=Y`, `/layout`           | `/plantas/<planta activa>/unifilar?nodo=Y`         |

La planta de `X` sale del catálogo de la organización (`Dispositivo.planta_id`). Un medidor
desconocido o sin planta se trata como "sin selección". La planta activa es la que devuelve
`GET /api/v1/planta/unifilar`. Sin ninguna planta, la entrada muestra "Tu organización todavía no
tiene plantas configuradas".

## Acceso invitado (cualquier ruta)

| Parámetro  | Valores       | Código                        |
| :--------- | :------------ | :---------------------------- |
| `guest`    | `true` \| `1` | `app/router/index.ts:143-148` |
| `demo`     | `true`        | idem                          |
| `invitado` | `true`        | idem                          |

Sin sesión iniciada, cualquiera de los tres (o la ruta `/demo`) entra como invitado y termina en
la ruta de la planta activa.
