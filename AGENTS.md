# AGENTS — Gobernanza de Agentes IA (app-datamaq)

## Paradigma

Spec-Driven Development (SDD) + Zero-Trust Code Generation. El guantelete de restricciones (`test_architecture.mjs`, `vue-tsc`, ESLint, Prettier, Vitest ≥85%, build) corre en el hook local `pre-push` (saltable con `--no-verify`) antes de cada push. El CI de GitHub (`ci.yml`) corre en cada PR hacia `develop` y `main` en el runner de GitHub (`USAR_RUNNER_PUBLICO=true`; sin esa variable, en el propio `datamaq-ci` con guarda anti-fork) (CI-2, `#94`), validando también la política de PR CI-8 (`scripts/verificar_politica_pr.mjs`: Conventional Commits, separación de capas y tope de 500 líneas). `main` está protegida y exige dos checks: «Gauntlet (lint, tipos, formato, arquitectura, cobertura, build)» y «Política de PR (CI-8)»; los despliegues a producción son manuales (decisión 2026-11-21): `deploy.yml` solo tiene `workflow_dispatch`, DevOps lo dispara desde `main` con confirmación del dueño. Todo merge a `develop` o `main` requiere verificar `gh pr checks` 100% en verde.

## Roles

> **Pendiente de decisión del dueño:** esta sección describe agentes DeepSeek/AGY. No se confirmó si siguen vigentes; el flujo actual usa sesiones padre e hijas.

- **`agente-orquestador` / `agente-ceo`:** gobernanza, alineación con el trinomio de valor, arbitraje.
- **`agente-plan` (DeepSeek-R1):** escribe `spec.md` y los tests RED (`tests/`). No toca `src/`.
- **`agente-builder` (DeepSeek-V4 Pro):** TDD RED → GREEN en `src/`, ejecuta y auto-repara el guantelete.
- **`agente-core-ui`:** design system (`shared/ui/`) y a11y (WCAG 2.1 AA).
- **`agente-estado-datos`:** stores Pinia + schemas Zod + contratos con `datamaq-telemetry`.
- **`agente-integraciones-api`:** cliente HTTP (Axios), interceptores, cliente WebSocket.
- **`agente-qa-calidad`:** `test_architecture.mjs`, `vue-tsc`, ESLint y tests.

## Gate de bloqueo

1. **Cambio grande** (pantalla nueva, contrato con el backend, varias capas o una decisión del dueño): sin spec aprobada en `specs/`, **prohibido** tocar `src/`. **Cambio chico** (arreglo, texto, ajuste visual): alcanza con el Issue y el PR. Ver [`specs/README.md`](./specs/README.md).
2. El builder escribe primero tests RED según la matriz de `spec.md`, luego implementa GREEN.
3. Prohibido relajar, comentar o borrar tests para ocultar fallos.
4. **Gauntlet y CI:**
   - `npm run gauntlet` corre en cada `git push` vía el hook `.husky/pre-push`. Atajo manual: `./scripts/pre-push.sh` (o `./scripts/ci.sh` con E2E). E2E (`npm run test:e2e`, Playwright) no forma parte del gauntlet: solo corre en `./scripts/ci.sh`, que ni el hook ni `ci.yml` ejecutan. El hook cachea en `.git/gauntlet-cache` (no trackeado) el último HEAD verificado: si coincide con el commit actual, el árbol está limpio y pasaron menos de 30 min, saltea lint/tipos/formato/arquitectura/cobertura y corre solo `npm run build`.
   - **GitHub Actions:** `ci.yml` corre en PR hacia `develop` y `main` en el runner de GitHub (CI-2, `#94`; ver `CONTRIBUTING.md`), ejecutando el gauntlet y la política de PR CI-8 (`scripts/verificar_politica_pr.mjs`). `deploy.yml` solo se dispara a mano (`workflow_dispatch`, decisión 2026-11-21) y su job `gate` falla si no corre desde `main`; el despliegue a producción lo hace DevOps con confirmación del dueño. Todo merge a `develop` o `main` se realiza solo tras verificar `gh pr checks` 100% en verde.
   - Ramas, Issues, PRs, merge y producción: ver [`CONTRIBUTING.md`](./CONTRIBUTING.md) (se aceptan PRs externos sujetos a `CONTRIBUTING.md` y DCO obligatorio).
5. **Commits y DCO:** ver [`CONTRIBUTING.md`](./CONTRIBUTING.md) (Conventional Commits + `Signed-off-by` obligatorio en CI). Los fixes colaterales descubiertos durante una tarea van en su propio commit `fix(...)`. Las sesiones asistidas deben incluir `Signed-off-by` con la identidad del dueño (`contacto@datamaq.com.ar`).

## Decisión de arquitectura vigente (Fase 3 — v1.9.0)

- **Jerarquía Planta→Área→Alimentador:** `Dispositivo.area_id`/`nodo_unifilar_id` (backend real,
  `GET /api/v1/planta/areas` y `GET /api/v1/planta/unifilar`) alimentan el selector jerárquico del
  Dashboard/Cargas. "Alimentador" es el nombre correcto (nodo/circuito eléctrico del unifilar) —
  no confundir con "Línea de producción" (jerarquía ISA-95, todavía sin modelar en backend).
- **Diagrama Unifilar en vivo (reactivado):** `SvgUnifilarCanvas` + `layoutUnifilar.ts` renderizan
  la topología real (lista plana de nodos por `parent_id`/`es_virtual`, desde
  `GET /api/v1/planta/unifilar`). El fixture mock `semillaPlantaLocalidadNorte.ts` y su cluster
  (presentador, potencia, alimentador, `NodoAlimentador`, `PanelTelemetriaAlimentador`,
  `SimboloBarraColectora`, `SimboloCapacitor`, `KonvaUnifilarCanvas`) fueron eliminados. Sin
  topología real (`topologiaConfigurada=false`) se muestra un estado vacío explícito, nunca datos de
  ejemplo.
- **Autenticación:** login real contra `datamaq-telemetry` (`POST /api/v1/auth/login`, JWT HS256, vigencia 480 min). La sesión viaja en la cookie HttpOnly `datamaq_token` emitida por el backend (el navegador la adjunta automáticamente); la SPA nunca lee ni almacena el token, nunca firma tokens y solo mantiene `{usuario, expiraEnMs}` en memoria. El cierre de sesión llama `POST /api/v1/auth/logout`. Contrato: `docs/contratos-api.md`. Las guardas de token del backend (`get_usuario_actual`) están activas.
- **WS `data`:** el subtópico `inst` publica el `LecturaInstantaneaDTO` normalizado (mismo contrato que REST) y se valida directo con `LecturaInstantaneaSchema` en `parsearMensajeInst` (`core/services/websocket.ts`). El normalizador legacy (`normalizarLecturaInstantanea`, arreglo `f` y raíz `root-n`) queda **solo como fallback** para backends anteriores u otros productores crudos.
- **Analítica de Calidad y Dimensionamiento (Thin Client / Backend SSOT):** Todo cálculo electrotécnico pesado (bancos de capacitores $Q_c$, penalizaciones en pesos y desbalances normativos) se procesa en el backend (`datamaq-telemetry`) y la SPA consume el bloque `AnaliticaCalidadEnergiaDTO`. Contrato: `docs/contratos-api.md`.

## Perímetro de Sesión y Prohibición Estricta de Hot-Patching

1. **Aislamiento de Repositorio:** El agente solo tiene autorización para leer y escribir dentro del árbol del repositorio activo (`app-datamaq`). Queda terminantemente prohibido modificar repositorios paralelos (ej. `datamaq-telemetry`) durante sesiones de frontend.
2. **VPS de Solo Lectura (Diagnóstico):** El VPS remoto es entorno de ejecución y producción. Queda **estrictamente prohibido modificar código en el VPS** (prohibido usar `vps-patch`, `sed`, scripts de escritura o hacer `git commit` directamente en el servidor). El acceso al VPS es exclusivamente para inspección de solo lectura (`journalctl`, `systemctl status`, `SELECT` en base de datos o verificación de red).
3. **Protocolo de Delegación Backend:** Si se detecta un faltante en la API o en la base de datos, el agente debe:
   - Implementar resiliencia en el cliente (ej. valores `default` en schemas Zod).
   - Generar un informe Markdown de delegación para el equipo backend.
   - **Nunca** intentar implementar o parchar el backend directamente en el servidor.

## Comunicación con Sesión Padre Orquestadora

**TODA respuesta, cierre de tarea o reporte de bloqueadores DEBE dirigirse al PADRE, no al dueño.**

**Protocolo (obligatorio):**

1. Carga la herramienta `SendMessage` (si está deferred, usa `ToolSearch("select:SendMessage")`)
2. Identifica el nombre de la sesión padre: viene en el traspaso o en `ListAgents`. **Nunca se fija en este documento**: los nombres de sesión cambian entre sesiones.
3. Envía mensaje a la sesión padre:
   ```
   SendMessage(to="<nombre-padre>",
     summary="[Resumen corto de lo que reportas]",
     message="[Detalle completo del cierre / bloqueador / status]")
   ```
4. Verifica que el resultado diga `"success":true`

**Ejemplos:**

```
✅ Correcto:
SendMessage(to="<nombre-padre>",
  summary="Opción A Auditoría UX/UI ✅",
  message="Refactor de rutas completado. Gauntlet 1200+ tests verde. Listo para verificación cruzada.")

❌ Incorrecto:
"Completé la tarea" (sin SendMessage → va a dueño)
SendMessage(to="<dueno>", ...) (envío directo al dueño)
```

**Criterio: ¿a quién reportar?**

- **Padre (sesión orquestadora):** Status de tarea, cierre de bloque, bloqueadores técnicos
- **Dueño:** Solo si padre te pide explícitamente

---

## Estilo de Respuesta Esperado — Revisión UX

Cuando la consulta sea sobre UI/UX (copys, flujos, componentes de interfaz), el agente debe
responder como experto en UX writing / diseño de interacción:

1. Mejorar el lenguaje técnico del pedido del usuario, no solo ejecutarlo literalmente.
2. Señalar explícitamente ambigüedades, contradicciones o redundancias detectadas — tanto en el
   pedido del usuario como en la interfaz/copy bajo revisión — nombrando la heurística o principio
   de UX que aplica (ej. Nielsen, match sistema-mundo real, prevención de errores).
3. Justificar la recomendación con el fundamento, no solo la conclusión.
