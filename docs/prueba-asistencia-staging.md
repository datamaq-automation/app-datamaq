# Prueba del asistente en staging (#325)

Comprueba el recorrido completo entre la app, `datamaq-telemetry` y Chatwoot. **No empezar hasta que la
orquestadora avise que staging está listo.** Se hace en `https://app-dev.datamaq.com.ar`, nunca en producción.

## Antes de empezar

- `api-dev` en telemetry `2969a6c9` o posterior y `app-dev` en app `196a295e` o posterior, en ese orden.
- Bandeja de clientes, robot y webhook creados en la **cuenta de pruebas** de Chatwoot, y sus cinco datos cargados
  en telemetry. Si falta uno, el botón «Asistencia» no aparece.
- **Quién hace de cliente:** una cuenta de prueba `operador`, activa, con organización y al menos una planta con un
  equipo. No sirve un `superadmin`: no ve el asistente y contesta desde Chatwoot. Sin organización, los avisos en vivo
  de un caso no llegan. La contraseña la escribe quien hace la prueba; no se manda por mensaje.
- **Al 2026-12-23 no hay ningún operador de prueba activo en staging** (DevOps, solo lectura). Hacen falta dos, de
  organizaciones distintas; el segundo es para «Entre clientes». Las cuentas copiadas de clientes no se usan.
- **Quién hace de DataMaq:** otra persona, o la misma en otro navegador, con acceso a esa bandeja.
- Topes: 20 mensajes cada 10 minutos y 5 casos por hora. Las dos vueltas de abajo usan 2 casos.
- Usar textos inventados, como «Prueba 1». Anotar la hora de cada respuesta.

## Escritorio (ventana de 1024 px o más)

| #   | Qué hacer                                                                             | Qué tiene que pasar                                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Entrar y mirar abajo a la derecha                                                     | Está el botón «Asistencia». En Chatwoot no se creó nada                                                                                                                   |
| 2   | Tocar «Asistencia»                                                                    | Se abre el panel con el saludo del «Asistente automático» y opciones. El resto de la pantalla se puede usar                                                               |
| 3   | Elegir «Hablar con una persona»                                                       | Si la cuenta ve más de una planta, pregunta cuál. Después dice que le pasa el pedido a DataMaq y «Te respondemos dentro de un día hábil». No quedan opciones              |
| 4   | Mirar Chatwoot                                                                        | Hay una conversación abierta con lo hablado y una nota interna con planta, motivo y pedido. La nota no se ve en la app                                                    |
| 5   | Desde Chatwoot, contestar «Prueba 1». **No recargar la app**                          | En segundos aparece sola al final, a la izquierda y firmada «DataMaq». La cabecera dice «Una persona de DataMaq»                                                          |
| 6   | Desplazar los mensajes hasta arriba de todo y contestar «Prueba 1 bis» desde Chatwoot | Lo que se lee no se mueve. Aparece «DataMaq respondió.» y «Ver respuesta», que lleva a «Prueba 1 bis». Si los mensajes entran sin desplazar, no hay aviso: aparece sola   |
| 7   | Escribir «Prueba 2» y enviar                                                          | Aparece a la derecha, con la hora, y «Mensaje guardado.». Puede decir unos segundos «Todavía no le llegó a DataMaq». Llega una sola vez a Chatwoot y el robot no contesta |
| 8   | Cerrar el panel y contestar «Prueba 3» desde Chatwoot                                 | El botón pasa a «Asistencia · Respuesta nueva». Al abrir se ve la respuesta                                                                                               |
| 9   | Con el panel abierto, apagar el Wi-Fi. Contestar «Prueba 4» desde Chatwoot            | No llega nada. El panel no avisa que está sin conexión                                                                                                                    |
| 10  | Sin Wi-Fi, escribir «Prueba 5» y enviar                                               | «No se pudo enviar. Tu mensaje sigue acá.» El texto sigue en el campo                                                                                                     |
| 11  | Encender el Wi-Fi. **No recargar**                                                    | En menos de un minuto aparece «Prueba 4», o el aviso «DataMaq respondió.» si no se está leyendo el final                                                                  |
| 12  | Tocar «Reintentar»                                                                    | «Prueba 5» se envía. En Chatwoot está una sola vez                                                                                                                        |
| 13  | Desde Chatwoot, resolver la conversación                                              | Sin recargar, el panel dice «Este caso está resuelto. Si escribís, se vuelve a abrir.»                                                                                    |
| 14  | Tocar «Mis pedidos»                                                                   | El caso figura «Resuelto»                                                                                                                                                 |
| 15  | Abrir ese caso y escribir «Prueba 6»                                                  | «El caso se volvió a abrir.», el estado pasa a «Abierto» y en Chatwoot se reabre. Volver a resolverlo                                                                     |

En el paso 9 no alcanza con el modo «Offline» de las herramientas del navegador: puede dejar viva la conexión en vivo.

## Celular

| #   | Qué hacer                                                             | Qué tiene que pasar                                                                                                                  |
| --- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Entrar con la misma cuenta                                            | No hay botón flotante                                                                                                                |
| 2   | Menú → «Asistencia técnica»                                           | Se abre directo el chat, a pantalla completa, con el saludo, las opciones y el campo abajo. Al tocar el campo, el teclado no lo tapa |
| 3   | Elegir «Hablar con una persona»                                       | Igual que en escritorio. Es un caso nuevo                                                                                            |
| 4   | Contestar desde Chatwoot, sin recargar, mientras se escribe           | La respuesta aparece sola al final. Lo que se está escribiendo no se pierde                                                          |
| 5   | Contestar desde el celular                                            | Llega una sola vez a Chatwoot                                                                                                        |
| 6   | Bloquear el teléfono un minuto. Contestar desde Chatwoot. Desbloquear | La respuesta aparece sola al volver, o el aviso si no se está leyendo el final                                                       |
| 7   | Poner modo avión, contestar desde Chatwoot y sacarlo                  | En menos de un minuto aparece la respuesta o el aviso                                                                                |
| 8   | Resolver desde Chatwoot                                               | Sin recargar, dice que el caso está resuelto                                                                                         |
| 9   | Tocar «Mis pedidos»                                                   | El caso figura «Resuelto»                                                                                                            |

Al volver a entrar desde el menú, el chat retoma un caso con respuesta sin leer o el último sin resolver. «Otra consulta»
empieza una charla nueva. Desde una alarma o un equipo no se abre un caso anterior. La lista de «Mis pedidos» no se
actualiza sola; se actualiza al entrar.

## Entre clientes

Con una segunda cuenta `operador` **de otra organización**, abrir la dirección del caso de la primera. Tiene que decir
«No encontramos ese caso, o no tenés acceso a su planta.», y no recibir ningún aviso mientras se conversa en él.

## Si algo falla

Anotar el paso, la hora, si se veía en Chatwoot y si aparece al recargar. Si aparece solo al recargar, falla el aviso en
vivo o el webhook. Si no aparece nunca, falla la lectura de Chatwoot. No copiar contraseñas ni datos de clientes.
