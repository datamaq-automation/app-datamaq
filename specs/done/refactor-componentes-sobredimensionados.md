# Spec: Higienización y descomposición modular de componentes > 700 líneas

**Estado:** terminada

## 1. Objetivo

Reducir la complejidad estructural de los 4 componentes sobredimensionados detectados sobre `origin/develop` (`e160d1b`) mediante extracciones incrementales y cohesivas, manteniendo cada PR estrictamente por debajo de 500 líneas de diff (CI-8).

| Componente                                          | Líneas iniciales (`e160d1b`) | Objetivo |
| --------------------------------------------------- | ---------------------------: | -------: |
| `src/shared/ui/ModalConectarMcp.vue`                |                          761 |    < 350 |
| `src/App.vue`                                       |                          784 |    < 350 |
| `src/features/telemetria/views/DashboardView.vue`   |                          889 |    < 350 |
| `src/features/telemetria/components/PowerChart.vue` |                         1146 |    < 400 |

## 2. Invariantes de no-regresión (obligatorios)

1. **Cero cambios funcionales ni visuales:** copy visible al usuario, clases/layout visual, rutas, contratos HTTP/WebSocket, `data-test` y props/emits públicos de los 4 componentes raíz permanecen idénticos.
2. **Calidad y seguridad:** prohibido introducir `: any`, `as any`, `@ts-ignore`, `eslint-disable`, `v-html` o bloques `catch` silenciosos.
3. **Arquitectura:** cumplimiento estricto de `test_architecture.mjs` (sin imports relativos, sin cruces prohibidos entre capas o features).
4. **Política de PR (CI-8):** todos los PRs apuntan a `develop`, tienen `< 500` líneas de diff y no mezclan tooling (`scripts/`, `.github/`) con `src/`.
5. **Verificación:** `npm run gauntlet` en verde (cobertura `>= 95%`), tests existentes intactos y nuevos tests unitarios para helpers/composables extraídos.

## 3. Plan de descomposición por componente

1. **`ModalConectarMcp.vue` (`src/shared/ui/`):**
   - Composable/helpers `useConectarMcp.ts` (snippets JSON/CLI, catálogo de prompts, formateo de fechas, portapapeles/descarga, gestión de tokens PAT).
   - Subcomponentes de pestañas: `ModalConectarMcpAvanzado.vue` (Desktop/CLI + Prompts) y `ModalConectarMcpTokens.vue` (Tokens PAT).
2. **`App.vue` (`src/app/`):**
   - Subcomponentes cohesivos en `src/app/components/` (header/navegación, barra lateral/drawer móvil, modales globales de sesión/inactividad).
   - Composable de coordinación de layout/sesión en `src/app/composables/` si aplica.
3. **`DashboardView.vue` (`src/features/telemetria/`):**
   - Subcomponentes cohesivos en `src/features/telemetria/components/` (cabecera/filtros, grillas de KPIs, paneles secundarios) y composables en `src/features/telemetria/composables/`.
4. **`PowerChart.vue` (`src/features/telemetria/`):**
   - Helpers puros para series, escalas, formateo temporal y opciones/geometría del gráfico en `src/features/telemetria/dominio/` o `components/`.
   - Subcomponentes para barra de controles, leyenda/tooltip o paneles auxiliares.
