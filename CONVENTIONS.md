# CONVENTIONS — app-datamaq

## Arquitectura (Feature-Sliced Design)

```
app/       orquesta: router, stores globales, bootstrap
features/  módulos de negocio autocontenidos (auth, telemetria, maquinas, cargas, unifilar)
core/      lógica pura: types, schemas Zod, http, services, composables
shared/    UI reutilizable + utils + config (cero dependencias internas)
```

### Las 7 reglas innegociables

1. **Dependencia de capas:** `shared` ← `core` ← `features` ← `app` (inward). `shared` no importa nada interno; `core` solo `shared`; `features` importa `core`/`shared` (nunca otras features ni `app`); `app` puede importar todo.
2. **Barriles controlados:** `export *` solo en `features/{feature}/index.ts`.
3. **Imports absolutos:** prohibido `../` entre capas; usar alias `@/`.
4. **Tipado estricto:** prohibido `any`, `@ts-ignore`, `@ts-nocheck`.
5. **Vistas delgadas:** los `.vue` solo orquestan; la lógica vive en `.ts`.
6. **Sin hardcodeo de integración:** URLs/timeouts vía `VITE_*` o `shared/config/`.
7. **Cero secretos en cliente:** solo variables `VITE_*` públicas.

## Separación `.ts` vs `.vue`

| Ext    | Rol                  | Dónde                                                                                             |
| :----- | :------------------- | :------------------------------------------------------------------------------------------------ |
| `.ts`  | Lógica pura y estado | `core/**`, `app/router`, `app/stores`, `features/*/stores`, `features/*/composables`, `shared/**` |
| `.vue` | Presentación         | `App.vue`, `features/*/components`, `features/*/views`, `shared/ui`                               |

`core/` es 100% `.ts`.

## Deuda técnica aceptada

- **`stores/unifilar.ts` lee `dispositivos`/`telemetria` vía duck-typing sobre `pinia._s`** (el mapa interno no público de Pinia) en vez de importarlos directamente. Es deliberado: `unifilar` y `telemetria` son features hermanas y la regla 1 prohíbe que una feature importe de otra (`test_architecture.mjs`, batería `check_layer_dependencies`, líneas ~132-140). Acceder a la store activa por nombre evita esa violación sin introducir inyección de dependencias. Alternativa futura si esto crece: una raíz de composición en `app/` que inyecte ambas stores a `unifilar` explícitamente, en vez de leerlas por duck-typing.

### Patrón: página wrapper en `app/` para orquestación cross-feature

Cuando un componente de una feature necesita datos/permisos de otra feature (típicamente `auth`),
la solución preferida — ya aplicada dos veces de forma independiente, en `DispositivosPage.vue`
(desacopla `authStore` de la feature `telemetria`) y en `UnifilarPage.vue`/`CargasPage.vue`
(threading de `totalDispositivos` hacia `unifilar`) — es:

1. Crear una página en `app/views/` que llama a los stores de ambas features (`app` puede importar
   todo, regla 1).
2. Pasar el dato/permiso resuelto como prop hacia el componente de la feature, en vez de que el
   componente importe el store ajeno directamente.
3. Apuntar el router a la página nueva, no al componente de la feature.

Es la alternativa preferida al duck-typing sobre `pinia._s` de arriba cuando el dato cruzado es
puntual (una prop, no un acceso genérico a cualquier store activa): más explícito, tipado, y
detectable por `test_architecture.mjs` si se rompe. El duck-typing sigue siendo la opción cuando
se necesita leer una store arbitraria por nombre sin conocerla de antemano.

## Testing

- `tests/unit/*.test.ts` — Vitest (schemas, services, stores, composables, utils)
- `tests/component/*.spec.ts` — Vitest + Vue Test Utils (SFC)
- `tests/e2e/*.spec.ts` — Playwright

## Convenciones de commit

Conventional Commits: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`.
