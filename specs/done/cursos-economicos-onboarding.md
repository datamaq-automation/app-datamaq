# Spec: Curso de onboarding económico en la sección Aprendizaje

**Estado:** terminada · retirada: la sección ya no existe (`decisions/2026-10-14_eliminar-seccion-aprendizaje.md`, repo padre).

> **Retirada (2026-10-14):** la sección Aprendizaje y su ruta se eliminaron de la app por
> decisión del dueño (`decisions/2026-10-14_eliminar-seccion-aprendizaje.md` en el repo padre).
> Esta spec describe una sección que ya no existe y queda solo como historia; no la sigas para
> implementar. El curso económico de `www-datamaq` no cambia.

> **Estado al escribirla:** aprobada (traspaso del padre `datamaq-c7`, 2026-10-09) · **Repo:** `app-datamaq`
> **Origen:** `/datamaq/specs/cursos-economicos-clientes.md` (repo padre), bloque `## Repo: app-datamaq`
> **Decisiones aplicables:** `/datamaq/decisions/2026-10-09_cursos-economicos-clientes.md` (repo padre) (D1–D6)

## 1. Objetivo y Contexto

**Objetivo:** que el cliente encuentre dentro de la app un curso de onboarding económico: 6 módulos
(C1–C6) donde cada uno explica el concepto, lo ancla a un renglón de la factura y **lleva al cliente
a la pantalla real** donde lo ve en su planta.

**Alcance:**

- Vista y ruta de Aprendizaje `/plantas/:plantaId/aprendizaje` (nombre `aprendizaje`) y entrada en la
  navegación.
- Contenido fuera del componente: archivo de contenido tipado y validado con schema Zod. El store
  `aprendizajeStore` con las 3 guías hardcodeadas se elimina.
- Por módulo: concepto (guion maestro), renglón de factura, "dónde lo ves en la app" (enlace por
  nombre de ruta) y una tarea concreta para la planta del cliente.
- D6: C5 (reactiva) y la línea base de C6 no tienen pantalla → el módulo lo dice y no enlaza.
- Enlace opcional al curso público de `www-datamaq` (URL configurable, no bloquea).

**Fuera de alcance:** cablear el banner de reactiva o Balance/CUSUM; datos reales de clientes (D4);
videos; `git push` sin autorización del dueño.

## 2. Dominio y Puertos

No hay dominio ni puertos: es contenido estático. Sin endpoints nuevos.

- `features/aprendizaje/schemas/cursoOnboarding.ts`: `CursoOnboardingSchema` (Zod) con el curso,
  sus módulos y sus enlaces.
- `features/aprendizaje/content/cursoOnboardingEconomico.ts`: contenido en español, validado al
  cargar con `CursoOnboardingSchema.parse`.

**Restricción de enlaces:** `enlace.ruta` solo admite nombres de ruta que existen en
`src/app/router/index.ts`: `planta` (dashboard sin selección → primer medidor), `facturas`,
`maquinas-planta`. Los tests verifican que existan en el router real.

## 3. Casos de Uso y DTOs

- `AprendizajePage.vue` (`src/app/views/`): compone el contenido y lee `plantaId` de la ruta. Va en
  `app/views` porque la vista usa el contenido de la feature, pero no importa otras features.
- Enlaces con `RouterLink` por nombre: `{ name, params: { plantaId } }`.
- Nav: entrada "Aprendizaje" tras "Facturas" (`App.vue`), `rutas: ['aprendizaje']`.

## 4. Matriz de Pruebas

| Caso                                                           | Tipo      | Archivo                                              |
| -------------------------------------------------------------- | --------- | ---------------------------------------------------- |
| El contenido cumple el schema y tiene C1–C6 en orden           | unit      | `tests/unit/cursoOnboardingEconomico.test.ts`        |
| Cada `enlace.ruta` existe en el router real                    | unit      | idem                                                 |
| C5 y la línea base de C6 no tienen enlace (D6)                 | unit      | idem                                                 |
| Todo ejemplo lleva el rótulo "Ejemplo ilustrativo" (D4)        | unit      | idem                                                 |
| Ningún módulo cita ENRE junto a EDELAP (D5)                    | unit      | idem                                                 |
| La página renderiza los 6 módulos y los enlaces con `plantaId` | component | `tests/component/AprendizajePage.spec.ts`            |
| Ruta `aprendizaje` registrada con `requiresAuth`               | unit      | `tests/unit/router.test.ts` (existente, se extiende) |

## 5. Criterios del Gauntlet

- `npm run gauntlet` verde (lint, type-check, format, arquitectura, cobertura, build).
- `test_architecture.mjs`: `features/aprendizaje` no importa otras features; sin `.vue` huérfanos
  (check de `bfcb0fc`).
- Commits atómicos: (1) spec, (2) contenido + schema + tests, eliminación del store,
  (3) ruta + página + nav.

## 6. Dudas y decisiones tomadas por la hija

- **Enlaces de C1 y C4 a `planta`:** la ruta `dashboard-dispositivo` exige un `dispositivoId` que la
  página no conoce; `planta` abre el primer medidor por contrato (`docs/parametros-url.md`).
  Aprobado por el padre.
- **C2 y C3 a `dashboard-nodo` con la acometida de la planta (corrección del padre):** la tarjeta de
  demanda de 15 min y la línea de potencia contratada dependen de `resumenNodo`, que solo existe con
  un nodo seleccionado (modo Σ Total no las tiene). La página resuelve el nodo `tipo: 'acometida'`
  con `obtenerNodosUnifilar` (de `core/services`, así no se importa `features/unifilar`) y confirma
  que tenga potencia contratada con la misma regla que `tieneDemandaMensual`. Sin esa acometida (hoy
  Hogar), el enlace cae a `planta` con el texto "Tu planta todavía no tiene potencia contratada
  cargada…" (D6). C2 conserva el enlace a `facturas` (costo estimado).
- **Enlace al curso público:** se lee de `VITE_URL_CURSO_PUBLICO`; si falta, no se muestra.
- **Store eliminado:** nadie lo importaba salvo su test; se reemplaza por el contenido tipado.
