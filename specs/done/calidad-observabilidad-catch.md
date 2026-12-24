# Spec: Remediación de Observabilidad (`catch` vacíos/silenciosos) y Seguridad (`v-html` en 2FA)

**Estado:** terminada

## 1. Objetivo y alcance

Remediar los hallazgos técnicos de observabilidad y seguridad detectados en la auditoría sobre `origin/develop` (`fccda8e`):

1. **Observabilidad en 22 bloques `catch` vacíos/silenciosos en `src/`:** registrar cada fallo mediante el logger estructurado del proyecto (`@/shared/utils/logger`: `logError`, `logWarn`, `logDebug`), sin `console.*` crudos ni volcado de tokens, credenciales o PII, preservando exactamente el fallback funcional y la UX actual.
2. **Endurecimiento de `vue/no-v-html` en `src/features/auth/components/ModalSetup2FA.vue:168`:** reemplazar el render directo con `v-html` por `<img :src="qrDataUri" ... />` sobre SVG validado y sanitizado, eliminando la única supresión `eslint-disable vue/no-v-html` en todo `src/`.

## 2. Restricciones y no-objetivos

- No modificar copy visible al usuario ni flujos funcionales.
- No modificar contratos con `datamaq-telemetry`.
- No tocar `TablaDispositivos.vue`, `main`, ni archivos de tooling (`scripts/`, `.github/`).
- Cumplir CI-8 (`< 500` líneas relevantes por PR, separación de capas, Conventional Commits).

## 3. Estrategia de PRs atómicos hacia `develop`

| PR   | Rama                                           | Alcance                                                                                  |
| ---- | ---------------------------------------------- | ---------------------------------------------------------------------------------------- |
| PR 1 | `fix/calidad-observabilidad-catch-servicios`   | Spec SDD + 9 `catch` en `core/`, servicios, stores, dominio y composables + tests Vitest |
| PR 2 | `fix/calidad-observabilidad-catch-componentes` | 13 `catch` en componentes y vistas + tests Vitest                                        |
| PR 3 | `fix/seguridad-modal-2fa-v-html`               | Remoción de `v-html` y `eslint-disable` en `ModalSetup2FA.vue` + tests XSS/sanitización  |

## 4. Detalle de remediación por archivo

### PR 1 — Core, servicios, stores, dominio y composables (9 ubicaciones)

- `src/app/stores/theme.ts` (`:18`, `:28`, `:54`): `logDebug` acotado ante bloqueo de `localStorage` en modo privado/entornos restringidos.
- `src/core/services/redireccionOAuth.ts` (`:35`): `logWarn('oauth:redireccion:url_invalida', ...)` sin volcar la URL completa (puede contener parámetros sensibles).
- `src/features/auth/composables/useInactividad.ts` (`:46`): `logDebug('auth:inactividad:router_no_disponible', ...)` cuando se invoca fuera de contexto Vue Router.
- `src/features/telemetria/dominio/alerta.ts` (`:83`): `logWarn('telemetria:alerta:error_formatear_hora', ...)`.
- `src/features/telemetria/services/sgeService.ts` (`:38`, `:56`): `logError('sge:error_cargar_competencias', ...)` y `logError('sge:error_registrar_acuse', { articuloId, error })` sin volcar comentarios del usuario.
- `src/features/unifilar/stores/unifilar.ts` (`:182`): `logError('unifilar:error_cargar_resumen_nodo', { plantaId, nodoId, error })`.

### PR 2 — Componentes y vistas (13 ubicaciones)

- `src/app/views/MaquinasPage.vue` (`:81`, `:97`): `logWarn` en fallos de creación y calibración preservando el modal abierto.
- `src/features/analisis-cargas/components/BandejaIntervalos.vue` (`:73`): `logWarn` en error de formateo de hora.
- `src/features/auth/components/SeccionIntegraciones.vue` (`:61`): `logWarn` en error de formateo de fecha.
- `src/features/oauth/views/OAuthConsentView.vue` (`:42`, `:104`): `logWarn` al parsear `redirect_uri` (sin volcar URI) y al cargar rol de sesión.
- `src/features/perfil/components/PerfilIntegracionesCard.vue` (`:80`): `logWarn` en error de formateo de fecha.
- `src/features/telemetria/components/PowerChart.vue` (`:354`, `:375`): `logDebug` en errores de formateo de etiquetas/tooltips.
- `src/features/telemetria/views/DispositivosView.vue` (`:79`): `logWarn` en fallo al guardar configuración.
- `src/shared/ui/ModalConectarMcp.vue` (`:188`, `:234`): `logError` al listar tokens MCP y `logWarn` en error de formateo de fecha.
- `src/shared/ui/VersionBadge.vue` (`:58`): `logDebug` si falla la consulta a `/__estado-dev` en modo dev.

### PR 3 — Seguridad `ModalSetup2FA.vue`

- Validar y sanitizar `datosSetup.qr_svg` (requerir documento `<svg>`, remover `<script>`, `<foreignObject>`, manejadores `on*` y esquemas `javascript:`).
- Renderizar mediante `<img v-if="qrDataUri" :src="qrDataUri" ... />` (`data:image/svg+xml;charset=utf-8,...`), eliminando `v-html` y el comentario `eslint-disable vue/no-v-html`.

## 5. Matriz de tests RED → GREEN

| Caso                                        | Archivo de test                            | Comportamiento verificado                                                                                  |
| ------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `sgeService` fallos de red                  | `tests/unit/sgeService.test.ts`            | `obtenerMisCompetencias` y `registrarAcuseCapacitacion` llaman a `logError` y retornan `null` sin lanzar   |
| `unifilar` fallo en resumen nodo            | `tests/unit/unifilarStore.test.ts`         | `seleccionarNodo` llama a `logError`, deja `resumenNodoSeleccionado = null` y `cargandoResumen = false`    |
| `redireccionOAuth` URL inválida             | `tests/unit/redireccionOAuth.test.ts`      | `validarUrlRedireccion` llama a `logWarn` sin exponer la URL y retorna `{ ok: false, motivo: 'invalida' }` |
| `OAuthConsentView` URI inválida y fallo rol | `tests/component/OAuthConsentView.spec.ts` | Registra `logWarn` en ambos `catch` y preserva el fallback de rol/redirección                              |
| `ModalConectarMcp` fallo al listar tokens   | `tests/component/ModalConectarMcp.spec.ts` | Registra `logError`, limpia `tokens` y finaliza estado de carga                                            |
| `ModalSetup2FA` render seguro y XSS         | `tests/component/ModalSetup2FA.spec.ts`    | Renderiza `<img src="data:image/svg+xml;...">` sin `v-html` y neutraliza `<script>` y atributos `on*`      |
