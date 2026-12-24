# Conversación dentro del caso de asistencia (#325)

**Estado:** en curso · **Falta:** probarla en staging con `datamaq-telemetry` y Chatwoot reales (#325). El código, las pruebas y la comparación del contrato están hechos.

**Estado al escribirla:** implementado con API simulada según el contrato aprobado; falta comparar con el OpenAPI de
`datamaq-telemetry`.
**Origen:** `specs/asistencia-responder-desde-chatwoot.md` (repo padre) y
`decisions/2026-12-23_asistencia-responde-desde-chatwoot.md` (repo padre).

## 1. Objetivo y contexto

DataMaq contesta los casos desde Chatwoot y el cliente lee y responde dentro de la app. La app habla solo
con telemetry.

## 2. Contrato esperado

Campos en `src/core/schemas/asistencia.ts` y rutas en `src/core/services/asistencia.ts`: el ajuste al
contrato definitivo va ahí. Los campos nuevos son opcionales: sin ellos, la pantalla queda como antes.

## 3. Comportamiento

- La descripción es el primer mensaje. Cada mensaje empieza con el autor en palabras.
- Una respuesta que llega con el caso abierto **no se inserta sola**: se avisa y espera a «Ver respuesta».
  Insertarla movería el campo mientras la persona escribe.
- Sin consultas por reloj: se busca al llegar el aviso de `/ws/live`, al recuperar el enlace y al volver a la pestaña. Lo que salió antes de un
  envío se descarta.
- La respuesta se marca leída cuando entra en pantalla.
- El texto no se pierde si falla el envío ni si el canal se apaga con la pantalla abierta.
- Reintentar usa la misma `clave_envio`; un 409 genera otra. El 429 trae los segundos en el cuerpo.
- Los mensajes se muestran en el orden de la lista: el `id` no sirve para ordenar.

## 4. Pruebas

`tests/component/ConversacionCaso.spec.ts`, `tests/unit/asistencia.test.ts` y
`tests/e2e/conversacionCaso.spec.ts`.

## 5. Pendiente

- Probarla en staging con telemetry y Chatwoot reales (#325).
- Hecho: la comparación con el contrato y el contador de respuestas (`GET /asistencia/sin-leer`).
