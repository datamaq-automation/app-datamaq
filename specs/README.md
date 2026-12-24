# Specs

Una spec describe un cambio **antes y durante** su construcción. Cómo funciona la app hoy está en
[`docs/`](../docs/README.md).

## Cuándo se escribe

- **Cambio grande** (pantalla nueva, contrato con el backend, varias capas o una decisión del dueño): spec.
- **Cambio chico** (arreglo, texto, ajuste visual): alcanza con el Issue y el PR.

## Dónde va

| Carpeta       | Qué tiene                                                           |
| ------------- | ------------------------------------------------------------------- |
| `specs/`      | Solo lo que está en construcción o todavía no se empezó             |
| `specs/done/` | Lo terminado o reemplazado. Es historia: no se sigue para programar |

## Estado

Va debajo del título y es uno de tres:

- `**Estado:** propuesta`: falta aprobarla o empezarla.
- `**Estado:** en curso · **Falta:** …`: dice exactamente qué falta.
- `**Estado:** terminada`: lo que pide existe en `src/` y tiene pruebas. Si otra la reemplazó, dice cuál.

«Estado al escribirla», en las specs viejas, es el dato original.

## Al terminar

En el mismo PR: lo que queda vigente pasa a `docs/`, el estado cambia a `terminada`, el archivo se mueve a
`specs/done/` con `git mv` y se corrigen los enlaces que lo citan.

Las citas a `decisions/` y a specs de otros repos aclaran de cuál son: `decisions/` está en el repo padre.
