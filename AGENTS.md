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

## Decisión de arquitectura vigente (Fase 3 — v1.7.0)

- **Autenticación:** login real contra `datamaq-telemetry` (`POST /api/auth/login`, JWT HS256, vigencia 480 min). La sesión viaja en la cookie HttpOnly `datamaq_token` emitida por el backend (el navegador la adjunta automáticamente); la SPA nunca lee ni almacena el token, nunca firma tokens y solo mantiene `{usuario, expiraEnMs}` en memoria. El cierre de sesión llama `POST /api/auth/logout`. Contrato: `docs/contratos-api.md`. Las guardas de token del backend (`get_usuario_actual`) están activas; las mejoras se coordinan vía `docs/delegaciones-backend.md`.
- **WS `data`:** el subtópico `inst` publica el `LecturaInstantaneaDTO` normalizado (mismo contrato que REST) y se valida directo con `LecturaInstantaneaSchema` en `parsearMensajeInst` (`core/services/websocket.ts`). El normalizador legacy (`normalizarLecturaInstantanea`, arreglo `f` y raíz `root-n`) queda **solo como fallback** para backends anteriores u otros productores crudos.
- **Analítica de Calidad y Dimensionamiento (Thin Client / Backend SSOT):** Todo cálculo electrotécnico pesado (bancos de capacitores $Q_c$, penalizaciones en pesos y desbalances normativos) se procesa en el backend (`datamaq-telemetry`) y la SPA consume el bloque `AnaliticaCalidadEnergiaDTO`. Contrato: `docs/contratos-api.md`.
