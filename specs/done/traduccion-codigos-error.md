# Traducción de códigos de error del backend a español

**Estado:** terminada

**Traspasada a hija:** sí · **Bloque cerrado:** no (cierre local; push diferido)
**Origen:** traspaso de datamaq-c7 (2026-10-09).

## 1. Objetivo y Contexto

Varias pantallas muestran `e.message` tal cual llega del backend. Desde `5703522`
(`fix(http): leer mensaje del cuerpo de error cuando no hay detail`) el interceptor también lee
`mensaje`, así que un 4xx de dominio muestra códigos snake_case (`codigo_invalido_o_expirado`,
`contrasena_debil`…). Antes ya se veían los `detail` de `HTTPException` (`maquina_no_encontrada`,
`forbidden`…): el problema es previo y más amplio.

Certezas verificadas (lectura de `datamaq-telemetry`, solo lectura):

- Códigos en `mensaje` (`src/adapters/presenters/error_presenter.py`): `codigo_2fa_invalido`,
  `contrasena_debil`, `setup_2fa_invalido`, `token_recuperacion_invalido`,
  `codigo_invalido_o_expirado`, `credenciales_invalidas`, `token_mfa_invalido`,
  `usuario_inactivo`, `2fa_no_disponible_para_invitado`, `envio_codigo_no_disponible`.
- Códigos en `detail` (`grep -rhoE 'detail=[^,)]{1,80}' src`): `alerta_no_encontrada`,
  `asistente_no_disponible`, `credenciales_invalidas`, `dispositivo_no_encontrado`,
  `evento_no_encontrado`, `forbidden`, `maquina_no_encontrada`, `planta_no_encontrada`,
  `sin_organizacion_asignada`, `2fa_no_disponible_para_invitado`.
- Textos humanos en `detail`/`mensaje`: `El servicio de billing está deshabilitado.`,
  `Usuario no encontrado.`, `Firma inválida.`, `Cambio no encontrado`,
  `El usuario autenticado no tiene organización asociada.`,
  `Ocurrió un error interno en el servidor.`, `El nombre de usuario '<x>' ya existe.`
- Textos técnicos que NO deben llegar a la UI: `Use case no inyectado`,
  `cambio_contrasena_no_disponible: falta OTP_HMAC_KEY`, `Error al evaluar alarma: {e}`,
  `Error procesando la consulta del asistente: {err}`, `Faltan headers de firma (...)`.
- Consumidores de `ApiError.message` que comparan códigos: `features/perfil/services/mensajesCambioContrasena.ts`
  (`error.message === 'credenciales_invalidas'` etc.) y los tests de `CambiarContrasenaPage.spec.ts`.

## 2. Dominio & Puertos

**Decisión de diseño (documentada aquí):**

1. **`ApiError` conserva el código.** Nuevo campo `codigo: string | undefined` (5.º parámetro del
   constructor, opcional). `message` pasa a ser **siempre texto para el usuario**. Las comparaciones
   programáticas usan `error.codigo`, nunca `error.message`.
2. **Catálogo único en `core/http/errores.ts`** (no en una feature, por FSD): `CODIGOS_ERROR`
   (código → texto), `TEXTOS_BACKEND_HUMANOS` (textos del backend que sí se muestran tal cual) y
   `mensajeGenericoPorStatus(status)`.
3. **Regla de traducción** (`traducirErrorBackend(texto, status)`):
   - Si `texto` tiene forma de código (`/^[a-z0-9_]+$/`): `codigo = texto`; `mensaje` = catálogo
     (`Object.hasOwn`, para no caer en `constructor` y similares) o, si es desconocido, el genérico por status.
   - Si `texto` está en `TEXTOS_BACKEND_HUMANOS` (o matchea `El nombre de usuario '…' ya existe.`):
     `mensaje = texto`, sin código.
   - Cualquier otro texto (técnico o desconocido): genérico por status. Nunca se muestra crudo.
   - Sin texto: timeout (`ECONNABORTED`) → mensaje de timeout; sin response → mensaje de red;
     resto → genérico por status.
4. **Las pantallas no cambian su código**: consumen `e.message`, que ya llega traducido. Por eso los
   tests de pantalla ejercitan el interceptor real (adapter de axios mockeado), no un `ApiError` armado a mano.

## 3. Casos de Uso & DTOs

- `ApiError(message, status?, retryAfterSegundos?, requestId?, codigo?)`.
- `mensajesCambioContrasena.ts`: pasa de `error.message === '<código>'` a `error.codigo === '<código>'`.
  Los textos de cada caso no cambian.
- Textos genéricos por status: 400 `La solicitud no es válida.`, 401 `Tu sesión venció. Volvé a iniciar sesión.`,
  403 `No tenés permiso para realizar esta acción.`, 404 `No se encontró el recurso solicitado.`,
  409 `La operación no se puede completar en el estado actual.`, 422 `Datos de entrada inválidos`,
  429 `Demasiadas solicitudes. Esperá unos minutos y volvé a intentar.`, ≥500 `Ocurrió un error en el servidor`,
  otro `No se pudo completar la operación. Intentá de nuevo.`

## 4. Matriz de Pruebas

| Caso                                                                                                                                                                   | Tipo           | Archivo                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------- |
| Catálogo: cada código del listado tiene texto en español                                                                                                               | unit           | `tests/unit/errores.test.ts`                    |
| Código desconocido snake_case → genérico por status, `codigo` conservado                                                                                               | unit           | `tests/unit/errores.test.ts`                    |
| `constructor`, `__proto__` no se resuelven contra el catálogo                                                                                                          | unit           | `tests/unit/errores.test.ts`                    |
| Texto humano permitido pasa tal cual; técnico → genérico                                                                                                               | unit           | `tests/unit/errores.test.ts`                    |
| Interceptor: `detail` / `mensaje` / sin cuerpo / timeout / red                                                                                                         | unit           | `tests/unit/client.test.ts`                     |
| `mensajesCambioContrasena` compara por `codigo`                                                                                                                        | unit           | `tests/unit/cambiarContrasena.test.ts`          |
| Pantallas de la lista (maquinas store, facturas store, ModalCalibrarMaquina, TarjetaCostoEnergia, CostoEstimadoFacturaCard, SuscripcionPage) muestran texto, no código | unit/component | `tests/unit/erroresTraducidosPantallas.test.ts` |

## 5. Criterios del Gauntlet

- `npm run lint`, `npm run type-check`, `npm run format:check`, `npm run test:architecture`,
  `npm run test:coverage` (≥85%), `npm run build` en verde.
- Ninguna pantalla de la lista muestra un código snake_case en el DOM ni en el store.
- Sin cambios en `datamaq-telemetry` (fuera de alcance). Hallazgos de `detail` con información
  técnica se reportan al padre.

## Dependencias

Independiente. Sin env vars. Sin llamadas reales: todos los tests mockean el adapter de axios.
