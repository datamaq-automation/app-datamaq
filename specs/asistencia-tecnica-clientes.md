# Spec: asistencia técnica a clientes en la app

**Estado:** en curso · **Falta:** probarla en staging con `datamaq-telemetry` y Chatwoot reales (#325). El código, las pruebas y la comparación del contrato están hechos.

> **Estado al escribirla:** construida con la API simulada; falta integrarla · **Fecha:** 2026-12-23 · **Issue:** `datamaq-automation/0-datamaq-orquestador#321`
> **Decisión:** `decisions/2026-12-23_asistencia-tecnica-a-clientes-en-la-app.md` (repo padre)
> **Contrato:** `specs/asistencia-tecnica-clientes.md` de `datamaq-telemetry`

## 1. Objetivo y contexto

**Objetivo:** reemplazar el chat «Co-Pilot» por «Asistencia técnica». Quien la usa es un cliente con el equipo ya instalado. No se reutiliza nada de `www-datamaq`.

**Alcance:** elegir planta, equipo y motivo; ver los hallazgos; «Pedir asistencia» si no alcanza; lista de casos con su estado. Se entra desde el menú y desde una alarma o un equipo sin señal, con el contexto ya cargado. Para `superadmin`, todos los casos y cambio de estado.

**Restricciones:** sin importes y visible para el técnico. Se quitan Groq y «en desarrollo». La conexión MCP queda en Perfil. Si la API falla, WhatsApp sigue a la vista. Usable a 360 px y con teclado. `/asistente` y `/soporte` siguen funcionando. No se construye ni se promete la respuesta dentro del caso: la decide el dueño.

## 2. Recorrido a 360 px

Una sola columna, en `/asistencia`:

1. **Entrada.** Menú → «Asistencia técnica», con la planta abierta. «Pedir asistencia» en una alarma (en Notificaciones y, en el teléfono, que no tiene ese panel, en el Dashboard), en un equipo «Sin conexión» de Dispositivos, o junto a «Sin datos nuevos» en el Dashboard: llegan con motivo y equipo elegidos, y la planta sale del equipo. En los equipos inactivos no se ofrece, porque no se espera que informen.
2. **Elegir.** Planta (solo si tiene más de una), «¿Qué te pasa?» con cinco opciones y equipo («Toda la planta» por defecto). Botón «Revisar», o «Continuar» si el motivo no revisa datos.
3. **Resultado.** El foco pasa a «Qué encontramos»: nivel en palabras, texto, equipo, hora del dato y sugerencia. Si algo de lo elegido cambia, el resultado se descarta.
4. **Pedir.** «¿No alcanza? Contanos qué pasa» y «Pedir asistencia». Se puede pedir aunque la revisión falle.
5. **Caso.** `/asistencia/casos/:id`: estado, fechas, lo que contó y lo que se encontró. Es el enlace del correo: sin sesión, pasa por el login y vuelve.
6. **Casos.** Debajo del formulario, del más nuevo al más viejo.

## 3. Diseño

- `core/schemas|types|services/asistencia.ts`: contrato y llamadas. `motivo`, `estado` y `nivel` son texto con etiqueta genérica de respaldo.
- `features/asistencia`: `AsistenciaView`, `CasoView` y sus componentes. `app/views/AsistenciaPage.vue` y `AsistenciaCasoPage.vue` les pasan plantas y rol.
- **Clave de envío:** un UUID por formulario, que se conserva al reintentar aunque cambie el texto. Si el primer envío llegó y se perdió la respuesta, el servidor devuelve ese caso o responde 409; con una clave nueva se habría duplicado. Tras el 409 se genera otra.
- **Errores:** 429 dice cuántos minutos esperar; 404 no distingue ajeno de inexistente; en los demás se conserva lo escrito.
- Se retira `features/copilot` y el modo inmersivo del layout, que solo usaba el chat.

## 4. Matriz de tests

| Regla                                                       | Test                                                            |
| ----------------------------------------------------------- | --------------------------------------------------------------- |
| Contexto precargado, planta única o varias, equipo inactivo | `tests/component/Asistencia.spec.ts`                            |
| Nivel con palabras, foco, revisión fallida                  | `tests/component/Asistencia.spec.ts`                            |
| Doble toque, reintento, 409 y 429                           | `tests/component/Asistencia.spec.ts`                            |
| Correo y cambio de estado solo para `superadmin`            | `tests/component/Asistencia.spec.ts`                            |
| Rutas del contrato y valores nuevos                         | `tests/unit/asistencia.test.ts`                                 |
| `/asistente`, `/soporte` y vuelta al caso tras el login     | `tests/unit/router.test.ts`, `tests/e2e/asistencia.spec.ts`     |
| Recorrido completo a 360 px y con teclado                   | `tests/e2e/asistencia.spec.ts`                                  |
| Accesibilidad, desborde y sin importes para el técnico      | `tests/e2e/accesibilidad.spec.ts`, `tests/e2e/uiPorRol.spec.ts` |

## 5. Pendiente

- Probarla en staging con telemetry y Chatwoot reales (#325).
- Hecho: las rutas están publicadas en `api-dev`, la app está en `develop` y DataMaq contesta desde Chatwoot.
