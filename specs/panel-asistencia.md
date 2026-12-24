# Spec: asistente en escritorio y en el teléfono (#325)

**Estado:** en curso · **Falta:** probarlo en staging con el robot real (#325). El código y las pruebas están hechos.

Contrato: `specs/asistencia-responder-desde-chatwoot.md` del repo padre, «Contrato del robot, aprobado».
La app muestra mensajes y opciones, y manda lo elegido o lo escrito. No decide qué se contesta.

## Piezas

- `stores/asistencia.ts`: saludo, conversación, caso, borrador y panel abierto. Solo en memoria; lo vacía la purga de sesión.
- `ChatAsistencia.vue`: el chat. Lo usan `PanelAsistencia.vue` (escritorio) y `ConversacionView.vue` (teléfono).
- `useHiloEnVivo.ts`: trae lo nuevo al llegar el aviso de `/ws/live`, compartido con la pantalla del caso. Sin consultas por reloj.
- Con el panel cerrado, el aviso pide `GET /sin-leer`: puede ser por algo propio, y recién la cuenta dice si hay respuesta.

## Reglas

- `GET /inicio` se pide una vez por sesión. Con 404 o `disponible=false` no hay chat y todo queda como antes, con WhatsApp en la barra.
- Panel desde 1024 px, para clientes. No está en las pantallas de asistencia.
- Nada se guarda hasta el primer mensaje. Con `caso_id` se pasa a las rutas del caso, sin opciones para elegir.
- Al abrir el panel: un caso con respuesta sin leer, la conversación sin terminar o el último caso propio sin resolver, en ese orden.
- En «Asistencia técnica», con asistente, el botón va primero y el formulario queda plegado. Desde una alarma o un equipo se ve abierto.
- Cambiar de opción después de una falla usa otra clave; reintentar la misma, no.
- Una persona puede contestar antes de que haya caso: sin opciones y con `POST /conversaciones/{id}/leido`.
- Con `409 conversacion_cerrada` o `puede_escribir=false` se ve el hilo, se conserva el texto y se ofrece empezar otra.
- Un `404 conversacion_no_encontrada` conserva el texto y permite empezar otra.
