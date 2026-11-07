# SPEC: Cableado del cambio de contraseña a los endpoints reales

> **Documento:** `specs/cambio-contrasena-cableado-backend.md`
> **Estado:** `aprobada` — 2026-10-09, aprobada por el dueño ("Confirmo") vía el padre `datamaq-c7`.
> Implementación local, **sin push** (decisión del dueño: push diferido). Sin `OTP_HMAC_KEY` en el VPS
> el backend responde 503; por eso los tests usan mocks del contrato, sin backend real.
> **Fecha:** 2026-10-09 · **Traspaso:** tarea 6 del padre `datamaq-2c`
> **Relacionados:** `docs/delegacion-backend-cambio-contrasena.md` (**desactualizado**, ver §1),
> `specs/cambio-contrasena-validado.md` (spec del repo padre)
> **Flag:** `VITE_FEATURE_CAMBIO_CONTRASENA` estaba **apagado por defecto** al redactar esta spec. Desde la
> decisión 2026-11-05 el flag se retiró y la ruta está activa sin variable. Esta spec no toca
> `.github/workflows/deploy.yml`.

---

## 1. Objetivo y Contexto

**Objetivo:** que `CambiarContraseñaPage.vue` use los endpoints reales de `datamaq-telemetry` en lugar
de los mocks (`mockRequestPasswordChangeCode`, `mockConfirmPasswordChange`), con mensajes de error en
español por cada status.

**Certezas verificadas (2026-10-09):**

- **El backend ya implementa E3–E5 en `origin/main`** (`datamaq-telemetry`, `3725083`). La delegación
  del 2026-10-08 dice "stubs", pero era anterior: los casos de uso llegaron en `dbdecf8`
  (2026-10-08, `feat(aplicacion): casos de uso de solicitar y confirmar cambio de contraseña`) y
  `4d0668f` (conteo de contraseñas erróneas en el límite de solicitudes).
- **Esos commits NO están en `597df6a`**, el commit que el padre declara desplegado. Por eso el
  despliegue real del backend todavía no tiene la lógica; hay que confirmarlo contra el VPS antes de
  encender el flag.
- Rutas en `src/infrastructure/fastapi/routes/auth_router.py`: `PATCH /request-password-change-code`
  (l.498) y `PATCH /confirm-password-change` (l.518). Ambas usan `get_usuario_actual` (JWT).
- Frontend hoy: `src/features/perfil/services/cambiarContraseñaService.ts` tiene el `patch` comentado y
  devuelve los mocks. El comentario habla de `apiClient`; **el cliente real es `httpClient`**
  (`src/core/http/client.ts`).
- Esquema Zod `src/features/perfil/schemas/cambiarContrasena.ts` usa `contraseña_actual` (con ñ); el
  backend espera `password_actual`.
- Ruta apagada: `src/app/router/index.ts:123`.

**Alcance:** servicio, schemas, mapeo de errores, página y tests, todo detrás del flag ya existente.

**Fuera de alcance:** encender el flag; tocar `deploy.yml`; cambiar el backend; agregar el enlace de
entrada en `PerfilView.vue` (pendiente de decisión del dueño, delegación §4.6).

---

## 2. Dominio & Puertos

Sin puertos nuevos. El servicio sigue siendo una función de `features/perfil/services/`.

### 2.1 Reglas de negocio que la UI debe reflejar (del backend, no se recalculan en el front)

| Regla                            | Valor                                  | Fuente                                                         |
| -------------------------------- | -------------------------------------- | -------------------------------------------------------------- |
| TTL del código                   | 10 min                                 | `domain/usuarios/servicios_contrasena.py` (`TTL_MINUTOS = 10`) |
| Intentos del código              | 5 y luego se invalida                  | `MAX_INTENTOS_CODIGO = 5`                                      |
| Solicitudes de código            | 5 cada 10 min                          | `MAX_SOLICITUDES = 5`, `VENTANA_SOLICITUDES_MINUTOS = 10`      |
| Solo vale el último código       | cada solicitud invalida las anteriores | `use_cases/cambio_contrasena.py:83-84`                         |
| Nueva ≠ actual, reglas de fuerza | 400 `contrasena_debil`                 | `use_cases/cambio_contrasena.py:162-164`                       |
| Tras cambiar                     | se revocan todas las sesiones          | `use_cases/cambio_contrasena.py:151`                           |

La UI **no** calcula el TTL ni los intentos por su cuenta: muestra lo que responde el backend.

### 2.2 Estados de la página

`paso1` (contraseña actual) → `paso2` (código + nueva contraseña) → `exito` (sesiones revocadas:
redirigir a `/login` con aviso). Un error 401 de sesión lleva a login como cualquier otra ruta protegida.

---

## 3. Casos de Uso & DTOs

### 3.1 Solicitar código

- **Request:** `PATCH /api/v1/auth/request-password-change-code`, body `{ "password_actual": string }`
  (`min_length=1`).
- **Response 200:** `{ "status": "codigo_enviado", "email_destino": string }` (`email_destino` ofuscado).
  **No hay campo `mensaje`**: en el Zod debe ser opcional (delegación §2.3).

| Status | `mensaje` del backend                                                  | Mensaje en la UI                                                                    |
| ------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 401    | `credenciales_invalidas`                                               | "La contraseña actual no es correcta."                                              |
| 401    | (token inválido)                                                       | Sesión vencida → login                                                              |
| 429    | `Demasiadas solicitudes de código. Espere 10 minutos.` + `Retry-After` | "Demasiadas solicitudes. Intentá de nuevo en {N} min."                              |
| 503    | `envio_codigo_no_disponible`                                           | "No pudimos enviar el código. Intentá más tarde."                                   |
| 503    | `cambio_contrasena_no_disponible: falta OTP_HMAC_KEY`                  | "El cambio de contraseña no está disponible en este momento." (sin detalle técnico) |
| 422    | Pydantic                                                               | "Revisá los datos ingresados."                                                      |

### 3.2 Confirmar cambio

- **Request:** `PATCH /api/v1/auth/confirm-password-change`, body
  `{ "codigo": "dddd", "password_nueva": string, "password_nueva_confirm": string }`.
  `codigo` debe cumplir `^[0-9]{4}$`. El mismatch de nuevas contraseñas lo valida el backend con
  `model_validator` (422).
- **Response 200:** `{ "status": "cambio_exitoso", "mensaje": string }`.

| Status | Origen                                                        | Mensaje en la UI                                                  |
| ------ | ------------------------------------------------------------- | ----------------------------------------------------------------- |
| 400    | `codigo_invalido_o_expirado`                                  | "El código es incorrecto o venció. Pedí uno nuevo."               |
| 400    | `contrasena_debil` (incluye "no puede ser igual a la actual") | Mostrar el detalle de reglas que devuelve el backend, en español. |
| 401    | sesión                                                        | Login                                                             |
| 422    | Pydantic (código ≠ 4 dígitos, campos faltantes, mismatch)     | Mensaje de campo, sin llamar de nuevo.                            |
| 429    | `DemasiadosIntentosError`                                     | "Demasiados intentos. Pedí un código nuevo más tarde."            |
| 503    | sin `OTP_HMAC_KEY`                                            | Igual que §3.1.                                                   |

Tras 200: el backend revoca todas las sesiones. **La SPA debe cerrar sesión local y redirigir a
`/login`** (no reintentar llamadas con la sesión anterior).

### 3.3 Cambios de contrato en el front

1. Renombrar `contraseña_actual` → `password_actual` en schema y servicio (delegación §2.1).
2. `CambiarContraseñaResponse`: `mensaje` opcional; agregar `email_destino` opcional.
3. Servicio: reemplazar los mocks por `httpClient.patch`, validando la respuesta con Zod (patrón de
   `src/core/services/auth.ts`). Los errores se dejan propagar como `ErrorHttp` del cliente; el mapeo a
   texto está en la página (o un helper de dominio puro).
4. Mantener los mocks **solo** en tests que no usan HTTP, o eliminarlos.

---

## 4. Matriz de Pruebas (TDD, RED primero)

Todos los casos con `httpClient` mockeado. Sin mocks de la función de servicio en los tests de página.

| #   | Archivo                                         | Caso                                                                               | Esperado                                              |
| --- | ----------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------- |
| T1  | `tests/unit/cambiarContrasenaService.test.ts`   | `requestPasswordChangeCode` envía `{password_actual}` a la ruta PATCH correcta     | payload exacto                                        |
| T2  | idem                                            | respuesta válida sin `mensaje`                                                     | parsea OK (campo opcional)                            |
| T3  | idem                                            | respuesta 200 con forma inválida                                                   | lanza error legible, no el dump de Zod                |
| T4  | idem                                            | `confirmPasswordChange` envía `codigo`, `password_nueva`, `password_nueva_confirm` | payload exacto                                        |
| T5  | `tests/component/CambiarContraseñaPage.spec.ts` | 401 en request                                                                     | mensaje "contraseña actual no es correcta", no avanza |
| T6  | idem                                            | 429 con `Retry-After: 300`                                                         | muestra "5 min"                                       |
| T7  | idem                                            | 503 `envio_codigo_no_disponible`                                                   | mensaje de envío                                      |
| T8  | idem                                            | 503 `falta OTP_HMAC_KEY`                                                           | mensaje genérico, sin el texto técnico                |
| T9  | idem                                            | 400 `codigo_invalido_o_expirado` en confirm                                        | mensaje de código                                     |
| T10 | idem                                            | 400 `contrasena_debil`                                                             | muestra el detalle                                    |
| T11 | idem                                            | 429 en confirm                                                                     | mensaje de intentos                                   |
| T12 | idem                                            | 200 en confirm                                                                     | llama logout local y redirige a `/login`              |
| T13 | idem                                            | 422 de Pydantic                                                                    | error de campo, sin llamar al backend otra vez        |
| T14 | `tests/unit/routerCambioContrasena.test.ts`     | flag apagado                                                                       | la ruta sigue sin registrarse (no regresión)          |

---

## 5. Criterios del Gauntlet

- Gauntlet completo (`npm run gauntlet`) verde.
- `grep -rn "mockRequestPasswordChangeCode\|mockConfirmPasswordChange" src` vacío (los mocks no quedan en
  producción). Si quedan en tests, documentado.
- `VITE_FEATURE_CAMBIO_CONTRASENA` **sin cambios** en `router/index.ts` y `deploy.yml` (criterio de 2026-10-09; superado por la decisión 2026-11-05, que retiró el flag).
- Sin push. Sin tocar `datamaq-telemetry`.
- Antes de activar la funcionalidad (fuera de esta spec; hoy ya activa): verificar en el VPS que `OTP_HMAC_KEY` existe y que
  el backend desplegado tiene `dbdecf8` o posterior.

---

## 6. Desviaciones y decisiones de implementación (CIERRE LOCAL)

Registradas al cerrar la implementación (2026-10-09). Lo aprobado por el padre está marcado.

- **T12 — cierre de sesión y redirección (desviación aprobada por el padre).** La spec pide que la
  página llame a logout local y redirija. `features/perfil` no puede importar el store de
  `features/auth` (FSD). La página dispara `auth:cambio-contrasena` y `src/main.ts` cierra la sesión
  local (`cerrarSesion` + reset de stores) y redirige a `/login?aviso=contrasena_cambiada`. No se llama
  a `/logout`: el backend ya revocó las sesiones. Mismo efecto que T12.
- **`contrasena_debil` — texto fijo (pedido por el padre).** El backend responde
  `400 {"error":"ValidationError","mensaje":"contrasena_debil"}` sin detalle de reglas
  (`error_presenter.py:125-126`). El mismo código cubre dos causas: no cumplir las reglas o ser igual a
  la actual. La UI muestra un texto fijo que cubre ambas; no se parsea nada. Las reglas de fuerza ya se
  validan en el cliente antes de enviar (`isStep2Valid`); el backend sigue siendo la autoridad.
- **`httpClient` lee `mensaje` como fallback (corrección de esta implementación).** `client.ts` solo
  leía `detail`; los errores de dominio llegan en `mensaje`. Sin este fallback el mapeo nunca recibía
  `codigo_invalido_o_expirado` ni `contrasena_debil`. Test: `tests/unit/client.test.ts`.
- **401 de contraseña actual incorrecta no cierra la sesión.** `client.ts` excluye solo
  `request-password-change-code` con `detail: credenciales_invalidas`. Sin esto, una contraseña mal
  tipeada cerraba la sesión. El 401 de token vencido sigue cerrando sesión.
- **Aviso en `/login`.** `LoginForm` muestra un aviso informativo (no un error) con
  `aviso=contrasena_cambiada`.
- **Mocks eliminados.** `mockRequestPasswordChangeCode` y `mockConfirmPasswordChange` ya no existen en
  `src`. Los tests de página mockean `httpClient` (contrato de §3), no el servicio.

**Pendiente fuera de esta spec:** encender el flag, `deploy.yml`, enlace en `PerfilView.vue`, y verificar
en el VPS que `OTP_HMAC_KEY` existe antes de encender.
