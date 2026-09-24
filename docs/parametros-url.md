# Parámetros de URL de la SPA

Estado de la vista que vive en la URL de `app.datamaq.com.ar`, para que un enlace abra exactamente
esa vista (deep linking) y recargar la página no la pierda. **No** son parámetros de la API: esos
están en [`contratos-api.md`](./contratos-api.md).

> [!WARNING]
> Estos nombres forman un contrato con quien recibe un enlace (clientes, consultoría). Renombrar o
> cambiar el formato de un parámetro rompe los enlaces ya compartidos: hacerlo con una spec y
> manteniendo el nombre anterior como alias.

## Dashboard (`/`)

| Parámetro       | Valores                                                                              | Si falta                                           | Código                                                                              |
| :-------------- | :----------------------------------------------------------------------------------- | :------------------------------------------------- | :---------------------------------------------------------------------------------- |
| `dispositivo`   | id del medidor                                                                       | primer medidor del catálogo (se escribe en la URL) | `features/telemetria/composables/useSeleccionTelemetria.ts`                         |
| `dispositivos`  | id del medidor (alias heredado de `dispositivo`)                                     | —                                                  | idem                                                                                |
| `nodo`          | id del nodo del unifilar (modo agregado)                                             | modo dispositivo                                   | idem                                                                                |
| `periodo`       | `1h`, `8h`, `24h`, `7d`: ancho de la ventana del gráfico de potencia                 | `24h` (no se escribe)                              | `features/telemetria/composables/useVentanaTemporalUrl.ts`, `dominio/ventanaUrl.ts` |
| `conta`         | ISO 8601 UTC sin milisegundos (`2026-09-20T14:00:00Z`): instante final de la ventana | en vivo (no se escribe)                            | idem                                                                                |
| `visualizacion` | `texto` \| `grafico`                                                                 | `grafico`                                          | `features/telemetria/composables/useSeleccionVisualizacion.ts`                      |

Reglas:

- `nodo` y `dispositivo` son excluyentes: si llegan los dos, gana `nodo` y se quita `dispositivo`.
- `periodo` desconocido, `conta` que no se puede interpretar o futura, o un parámetro repetido →
  vuelve al valor por defecto sin error y se limpia la URL.
- `periodo` y `conta` se conservan al cambiar de medidor o de nodo (comparar el mismo turno entre
  equipos).
- Todo se escribe con `router.replace` (no `push`), así ◀ ▶ no llenan el historial del
  navegador; `visualizacion` es la excepción y usa `push`.
- En la API, el mismo concepto que `periodo` + `conta` se llama `hours` + `hasta`.

Ejemplo: `/?dispositivo=d1&periodo=8h&conta=2026-09-20T14:00:00Z` abre el medidor `d1` en las 8 h
que terminan el 20/09 a las 14:00 UTC (11:00 en Argentina).

## Unifilar (`/unifilar`)

| Parámetro | Valores                  | Código                                     |
| :-------- | :----------------------- | :----------------------------------------- |
| `nodo`    | id del nodo seleccionado | `features/unifilar/views/UnifilarView.vue` |

## Acceso invitado (cualquier ruta)

| Parámetro  | Valores       | Código                       |
| :--------- | :------------ | :--------------------------- |
| `guest`    | `true` \| `1` | `app/router/index.ts:97-101` |
| `demo`     | `true`        | idem                         |
| `invitado` | `true`        | idem                         |

Sin sesión iniciada, cualquiera de los tres (o la ruta `/demo`) entra como invitado.
