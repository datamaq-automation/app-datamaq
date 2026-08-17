# AGENTS — Gobernanza de Agentes IA (app-datamaq)

## Paradigma

Spec-Driven Development (SDD) + Zero-Trust Code Generation. Ningún código se fusiona sin superar el 100% del guantelete de restricciones (`test_architecture.mjs`, `vue-tsc`, ESLint, Prettier, Vitest ≥85%, Playwright).

## Roles

- **`agente-orquestador` / `agente-ceo`:** gobernanza, alineación con el trinomio de valor, arbitraje.
- **`agente-plan` (DeepSeek-R1):** escribe `spec.md` y los tests RED (`tests/`). No toca `src/`.
- **`agente-builder` (DeepSeek-V4 Pro):** TDD RED → GREEN en `src/`, ejecuta y auto-repara el guantelete.
- **`agente-core-ui`:** design system (`shared/ui/`) y a11y (WCAG 2.1 AA).
- **`agente-estado-datos`:** stores Pinia + schemas Zod + contratos con `datamaq-telemetry`.
- **`agente-integraciones-api`:** cliente HTTP (Axios), interceptores, cliente WebSocket.
- **`agente-qa-calidad`:** `test_architecture.mjs`, `vue-tsc`, ESLint y tests.

## Gate de bloqueo

1. Sin `spec.md` aprobado → **prohibido** tocar `src/`.
2. El builder escribe primero tests RED según la matriz de `spec.md`, luego implementa GREEN.
3. Prohibido relajar, comentar o borrar tests para ocultar fallos.
4. Gauntlet: `./scripts/pre-push.sh` (o `./scripts/ci.sh` con E2E) debe terminar con exit code 0.

## Decisión de arquitectura vigente (Fase 1)

- **Autenticación:** login demo local (sesión simulada en `localStorage`). El backend `datamaq-telemetry` no expone endpoint de auth. Contrato futuro: `docs/contrato-auth.md`.
- **WS `data`:** payload MQTT crudo → normalizador en `core/services/websocket.ts`.
