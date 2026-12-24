# SPEC: Guía de conexión MCP con el conector OAuth y texto de aceptación (app-datamaq)

**Estado:** en curso · **Falta:** probar la conexión OAuth de punta a punta en desarrollo y encender `VITE_FEATURE_GUIA_MCP`. El código y las pruebas están hechos.

> **Issue:** #52 (auditoría de origen: #50) · **Repo:** app-datamaq · **Estado al escribirla:** aprobado por el padre (datamaq-d7) con los ajustes a), b) y c) incorporados. Rama `feat/issue-52-guia-mcp-oauth` desde `origin/dev`.
> **Decisiones:** `decisions/2026-10-15_guia-mcp-conector-oauth.md`, `decisions/2026-10-18_base-legal-datos-de-terceros-mcp.md`, `decisions/2026-10-18_riesgo-aaip-aceptado-para-el-release.md`, `decisions/2026-10-15_alcance-mvp.md`, `decisions/2026-10-15_mcp-no-expone-direccion-ni-coordenadas.md`, `decisions/2026-10-15_canvas-del-cliente-como-contexto-del-mcp.md` (repo padre).
> **Flag:** `VITE_FEATURE_GUIA_MCP` (apagado por defecto). Este spec no lo enciende.

---

## 1. Objetivo y Contexto

Reescribir la guía de conexión del MCP al conector OAuth (Claude y ChatGPT) con el texto de aceptación aprobado (cliente y `superadmin`), apuntar `integracionesService.ts` a los endpoints reales, retirar los botones de token personal del flujo de la guía y corregir los tests que fijan lo viejo. Issue #52.

## 2. Dominio y Puertos

No hay entidades de dominio nuevas. Son cambios de presentación y de cliente HTTP.

- **Texto de aceptación del cliente** (aprobado 2026-10-18): «El MCP entrega a la IA del cliente solo datos de su propia organización: consumos, potencias, alertas, nombres de plantas, máquinas y dispositivos, e información de negocio que el propio cliente declaró (canvas de 9 bloques). No entrega dirección ni coordenadas. El cliente conecta su IA por decisión propia y acepta un texto que le informa qué datos salen.»
- **Texto de aceptación del `superadmin`** (regla 2026-10-18): debe decir que la IA recibe datos de **todas las organizaciones** y que el proveedor de IA trata los datos bajo sus propios términos. No reutiliza el texto del cliente.
- **Restricciones de contenido:** no prometer corte inmediato del token ni de conexiones abiertas (Issue #35); no afirmar inscripción ante la AAIP (`2026-10-18_riesgo-aaip-aceptado-para-el-release`); el canvas se presenta como dato declarado por el cliente.
- **Endpoints reales** (verificados en `datamaq-telemetry`, solo lectura):
  - `GET /api/v1/oauth/consent-info` → `oauth_router.py:130` (DTO `OAuthConsentInfoResponseDTO`, `oauth_dtos.py:34`).
  - `GET /api/v1/usuarios/integraciones` → `oauth_router.py:289`.
  - `DELETE /api/v1/usuarios/integraciones/{client_id}` → `oauth_router.py:299`.
- **Endpoints que el front llama hoy y no existen:** `/api/v1/integraciones/mcp/token*` (`integracionesService.ts:18,34`) y `/api/v1/oauth/aplicaciones-conectadas` (`:50,69`). Se retiran del flujo de la guía.
- **Pantalla de consentimiento:** `src/features/oauth/views/OAuthConsentView.vue` (botón «Autorizar Conexión», línea 502), ya existente en `origin/dev`.

## 3. Casos de Uso & DTOs

### 3.1 Punto de partida de la rama (decisión del padre, 2026-10-18)

`GuiaConexionMcpClaude.vue` y su test **no están en `origin/dev`**. Solo existen en `feat/guia-conexion-mcp-claude` (= `wip/app-main-local`), en dos commits:

- `1071e9d` `feat(ui): guía de conexión del MCP para Claude, detrás de un flag`
- `815d600` `feat(ui): enganchar la guía de conexión MCP en el panel de integraciones`

La rama de trabajo parte de `origin/dev`. Esos dos commits se traen con `cherry-pick` (conservan el flag `VITE_FEATURE_GUIA_MCP` y el enganche en `PerfilIntegracionesCard`). Encima se reescribe en commits aparte. **No se rehace el componente desde cero.**

### 3.2 Guía (`src/features/perfil/components/GuiaConexionMcpClaude.vue`)

- Pasos para el conector OAuth de Claude y de ChatGPT: agregar DataMaq como conector desde la configuración del proveedor, con su URL de servidor MCP, y autorizar en la pantalla de consentimiento. Sin copiar token ni editar archivos locales.
- Quitar el bloque de «Copiar Token» y «Configuración de Claude Desktop» de la guía.
- Sección «Para desconectar»: desconectar desde `/perfil` (integraciones). Sin promesa de corte inmediato: se dice que el acceso deja de renovarse y se puede revisar en la lista de conexiones (Issue #35).
- Sección «Aceptación de datos»: reemplaza el `[Pendiente]` por el texto del cliente. Si el usuario es `superadmin`, muestra el texto del superadmin (ver 3.4).
- Presenta el canvas como «información de negocio que tú declaraste».

### 3.3 Integraciones (`src/core/services/integracionesService.ts`, `src/features/perfil/services/integracionesService.ts`)

- Listado: `GET /api/v1/usuarios/integraciones`.
- Desconexión: `DELETE /api/v1/usuarios/integraciones/{client_id}`.
- Se retiran las funciones que llaman a `/api/v1/integraciones/mcp/token*` y a `/api/v1/oauth/aplicaciones-conectadas` del flujo de la guía. `PerfilIntegracionesCard.vue:264-277` deja de montar «Copiar Token» y «Regenerar Token» (token personal).

### 3.4 Texto de aceptación según rol — **decidido: opción A**

`OAuthConsentInfoResponseDTO` (`oauth_dtos.py:34-43`) **no incluye el rol** del usuario. Decisión del padre (2026-10-18): **opción A**, la app lee el rol de `authStore` (sesión ya cargada) y elige el texto. Sin cambio de backend. La opción B (agregar `rol` al DTO en `datamaq-telemetry`) queda fuera de este spec.

**Regla (ajuste b):** el rol de `authStore` se usa **solo para elegir qué texto mostrar**. No es un control de seguridad: el acceso real a los datos lo decide el backend por el token y sus claims. Un usuario que altere el rol local solo vería otro texto de aceptación, no obtendría datos distintos.

Ubicación de la lógica de selección: `src/core/constants/aceptacionMcp.ts` (no `features/`, porque `features/` no puede importarse entre sí según `test_architecture.mjs`). Lo consumen la guía (`features/perfil`) y la pantalla de consentimiento (`features/oauth`).

**Desviación de implementación (registrada 2026-10-18):** `test_architecture.mjs` solo permite `auth → perfil`. Por eso:

- `features/oauth` **no** importa `authStore`. `OAuthConsentView.vue` lee el rol con `obtenerUsuarioActual()` de `core/services/auth` (la misma llamada que ya usa `PerfilView`). Si falla, muestra el texto del cliente.
- `features/perfil` **no** importa `authStore`. `PerfilView` (en `features/auth`) pasa `auth.rol` como prop a `PerfilIntegracionesCard`, y esta a `GuiaConexionMcpClaude`. Así la guía usa el rol de `authStore` sin importarlo.

### 3.5 Texto de aceptación en dos lugares (ajuste a)

El texto de aceptación aparece en **dos** lugares, con el mismo contenido según rol:

1. **Guía**, sección «Aceptación de datos» (`GuiaConexionMcpClaude.vue`).
2. **Pantalla de autorización** `src/features/oauth/views/OAuthConsentView.vue`, junto al botón «Autorizar Conexión» (línea 502).

Ambos leen las mismas constantes de `src/core/constants/aceptacionMcp.ts`: `TEXTO_ACEPTACION_CLIENTE` y `TEXTO_ACEPTACION_SUPERADMIN`. No hay texto duplicado en componentes.

### 3.6 Alcance del permiso (ajuste c)

Los textos nuevos **no prometen scopes ni «solo lectura» como garantía**: hoy el backend no impone el scope (Issues #46 y #54). El texto sobre lo que el token puede hacer se escribe solo con la formulación aprobada por el dueño (datos de la organización que salen, sin prometer permisos). Ese texto vive aislado en la constante `ALCANCE_PERMISO_MCP` de `src/core/constants/aceptacionMcp.ts`, para poder cambiarlo sin tocar componentes. Si el dueño decide otra formulación, el padre avisa y solo cambia esa constante.

Texto de `ALCANCE_PERMISO_MCP` (pendiente de confirmación del padre): «Esta conexión permite a la IA recibir los datos descritos en este texto.» Es neutro para el cliente y el superadmin, y no afirma que el backend limite el permiso. Ver también la constante de selección `textoAceptacionPorRol`.

**Planta asociada (Issue #54):** `OAuthConsentView.vue:399` no puede mostrar un nombre fabricado. Si `planta_activa_nombre` llega `null` o ausente, muestra «Sin planta asignada». Nunca «Planta Principal» (ver T11).

Prohibido en cualquier texto nuevo: «solo lectura», «solo puede leer», «acceso limitado a lectura», «revocación inmediata», «corte inmediato», «inscripta ante la AAIP».

## 4. Matriz de Pruebas

| #   | Caso                                                                                                                                                                                | Archivo de test                                                   | Tipo      |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------- |
| T1  | La guía no renderiza nada con el flag apagado                                                                                                                                       | `GuiaConexionMcpClaude.spec.ts` (existente, `:11-16`)             | Component |
| T2  | Con el flag encendido muestra los pasos del conector OAuth (Claude y ChatGPT)                                                                                                       | `GuiaConexionMcpClaude.spec.ts` (reemplaza `:19-27`)              | Component |
| T3  | **Corrige** `:30-35`: ahora **sí** menciona ChatGPT y no menciona token personal                                                                                                    | `GuiaConexionMcpClaude.spec.ts`                                   | Component |
| T4  | Muestra el texto de aceptación del cliente (no `[Pendiente]`)                                                                                                                       | `GuiaConexionMcpClaude.spec.ts` (reemplaza `:38-42`)              | Component |
| T5  | Con rol `superadmin` muestra el texto del superadmin (todas las organizaciones)                                                                                                     | `GuiaConexionMcpClaude.spec.ts`                                   | Component |
| T6  | Ningún texto afirma corte inmediato, ni inscripción ante la AAIP                                                                                                                    | `GuiaConexionMcpClaude.spec.ts`                                   | Component |
| T7  | `PerfilIntegracionesCard` no muestra «Copiar Token» ni «Regenerar Token»                                                                                                            | `PerfilIntegracionesCard.spec.ts`                                 | Component |
| T8  | `listarIntegracionesUsuario` / `revocarIntegracionUsuario` llaman a `/api/v1/usuarios/integraciones`                                                                                | `tests/unit/oauthService.test.ts` (existente)                     | Unit      |
| T9  | `OAuthConsentView`: el cliente ve `TEXTO_ACEPTACION_CLIENTE` junto a «Autorizar Conexión»; el `superadmin` ve `TEXTO_ACEPTACION_SUPERADMIN`; ninguno afirma corte inmediato ni AAIP | `tests/component/OAuthConsentView.spec.ts` (existente, se amplía) | Component |
| T10 | Ningún texto nuevo contiene «solo lectura», «corte inmediato» ni «AAIP» (guarda sobre `aceptacionMcp.ts`)                                                                           | `tests/unit/aceptacionMcp.test.ts` (nuevo)                        | Unit      |

Los tests se escriben primero en RED (AGENTS: TDD RED → GREEN).

## 5. Criterios del Gauntlet

- Gauntlet local verde (`npm run gauntlet`, vía hook pre-push) antes de cada push. Sin `--no-verify`.
- `vue-tsc --noEmit`, eslint y prettier en verde. Prettier también cubre los `.md` del spec.
- Cobertura ≥ 85 % (política del gauntlet).
- Flag `VITE_FEATURE_GUIA_MCP` **apagado** en `.env.example` y en producción. No se enciende en esta rama.
- No se prueba contra producción. El flujo OAuth de punta a punta con Claude y con ChatGPT **no se verifica aquí**: es criterio de aceptación pendiente, en `dev`, antes del release.
- Commits atómicos: cherry-pick de `1071e9d` y `815d600` como están; después un commit por capa (guía, integraciones, tests).

### 5.1 Decisiones cerradas por el padre

1. Texto del superadmin: **opción A** (rol de `authStore`, sin cambio de backend). Ver 3.4.
2. Commits de la guía: **se traen tal cual** con cherry-pick (`1071e9d`, `815d600`); lo que cambie se reescribe en commits aparte. Ver 3.1.
3. Ajustes a), b) y c) del padre incorporados en 3.4, 3.5 y 3.6, con T9 y T10.
