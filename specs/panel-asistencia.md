# Spec: asistente en escritorio y en el teléfono (#325)

**Estado:** en curso · **Falta:** probarlo en staging con el robot real (#325). El código y las pruebas están hechos.

Contrato: `specs/asistencia-responder-desde-chatwoot.md` del repo padre, «Contrato del robot, aprobado».
La app muestra mensajes y opciones, y manda lo elegido o lo escrito. No decide qué se contesta.

## Piezas

- `stores/asistencia.ts`: saludo, conversación, caso, borrador y panel abierto. Solo en memoria; lo vacía la purga de sesión.
- `ChatAsistencia.vue`: el chat. Lo usan `PanelAsistencia.vue` (panel flotante) y `ConversacionView.vue` (la pantalla `/asistencia`).
- `MarcoChat.vue`: todo lo visible en el teléfono y una columna centrada desde 768 px. `CabeceraChat.vue` y `BurbujaMensaje.vue` son las mismas en el panel, la pantalla y el caso.
- `useHiloEnVivo.ts`: trae lo nuevo al llegar el aviso de `/ws/live`, compartido con la pantalla del caso. Sin consultas por reloj.
- Con el panel cerrado, el aviso pide `GET /sin-leer`: puede ser por algo propio, y recién la cuenta dice si hay respuesta.

## Reglas

- `GET /inicio` se pide una vez por sesión. Con 404 o `disponible=false` no hay chat y todo queda como antes, con WhatsApp en la barra.
- Panel desde 1024 px, para clientes. No está en las pantallas de asistencia.
- Nada se guarda hasta el primer mensaje. Con `caso_id` se pasa a las rutas del caso, sin opciones para elegir.
- Al abrir el panel: un caso con respuesta sin leer, la conversación sin terminar o el último caso propio sin resolver, en ese orden.
- `/asistencia` es el chat (`decisions/2026-12-26_asistencia-de-la-app-como-el-chat-de-la-web.md` del repo padre). Los casos y el formulario están en `/asistencia/pedidos`. Sin asistente, y para el superadmin, `/asistencia` muestra eso mismo.
- `/asistencia/conversacion` redirige a `/asistencia` y conserva la planta y el equipo.
- Desde el menú, el chat retoma lo mismo que el panel. Desde una alarma o un equipo no abre casos anteriores, y va con esa planta y ese equipo.
- Desde una alarma o un equipo, el nombre del equipo queda a la vista y la opción `motivo:<motivo>` va primera y destacada. La toca la persona; si el asistente no la ofrece, queda el menú normal.
- El contexto viaja solo con el primer mensaje. Con una conversación sin terminar el servidor sigue en esa, y la pantalla hace elegir: «Consultar por <equipo>» manda `nueva: true` con el primer mensaje (el servidor cierra la anterior recién ahí) o «Seguir la anterior».
- `409 conversacion_con_persona`: no se guardó nada. Se dice que ya hay alguien de DataMaq, se conserva el texto y se ofrece seguir ahí.
- Solo se desplazan los mensajes. Leyendo el final, lo nuevo aparece solo; más arriba, un aviso permite bajar.
- Cambiar de opción después de una falla usa otra clave; reintentar la misma, no.
- Una persona puede contestar antes de que haya caso: sin opciones y con `POST /conversaciones/{id}/leido`.
- Con `409 conversacion_cerrada` o `puede_escribir=false` se ve el hilo, se conserva el texto y se ofrece empezar otra.
- Un `404 conversacion_no_encontrada` conserva el texto y permite empezar otra.
