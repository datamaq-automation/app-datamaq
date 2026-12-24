# Reglas vigentes de la app

Cómo se comporta la app hoy, para lo que no está en los otros documentos de esta carpeta. Salió de specs ya
terminadas: el enlace lleva al detalle y a la historia. Si el código cambia una regla, se cambia acá en el mismo PR.

## Sesión

- **Cierre por inactividad:** aviso a los 15 minutos y cierre a los 20, con vuelta a `/login`
  (`src/features/auth/composables/useInactividad.ts`).
- **Al cerrar la sesión no queda nada del usuario anterior:** se cortan los WebSocket, se vacían los stores y se
  borran `sessionStorage` y `localStorage`, salvo el tema (`src/core/services/purgaSesion.ts`,
  [spec](../specs/done/aislamiento-sesion-dispositivos.md)).
- **Un equipo que no está en el catálogo del usuario no queda seleccionado:** se pasa al primero o a ninguno.
- **Cybersyn es solo para cooperativas:** otra organización no entra y ve el motivo
  (`soloCooperativas` en `src/shared/config/marcas.ts`, [spec](../specs/done/restriccion-acceso-cybersyn.md)).

## Estado de los datos

- Con el enlace activo: hasta 30 s, «En vivo»; hasta 15 min, «Actualizado» con su edad; después, «Sin datos
  nuevos». Los medidores informan cada 5 minutos.
- Sin WebSocket se consulta cada 30 s, y se deja de consultar cuando vuelve
  ([spec](../specs/done/inmediatez-frontend-powerchart-y-polling.md)).
- Sin plantas configuradas se muestra una explicación, no un error con «Reintentar»
  ([spec](../specs/done/empty-state-sin-plantas.md)).
- Una planta ajena o inexistente muestra el mismo aviso y lleva a la planta activa. El aviso no dice cuál de los
  dos casos es, para no revelar si la planta existe ([spec](../specs/done/planta-y-seleccion-en-path.md)).

## Gráfico de potencia

- **Puntos según la ventana:** 1 h, cada 5 min; 8 h y 24 h, cada 15 min, alineados a los bloques que factura la
  distribuidora; 7 días, cada 4 h ([spec](../specs/done/granularidad-facturacion-powerchart.md)).
- **Techo del eje:** sale de las lecturas visibles y de la potencia de referencia del backend, para que no salte al
  cambiar de ventana. La potencia contratada solo lo mueve en la acometida de media tensión
  ([escala](../specs/done/escala-fija-potencia-activa.md),
  [contratada](../specs/done/potencia-contratada-y-adquirida.md)).
- **Demanda contra la contratada:** advertencia desde el 90 % y exceso por encima del 100 %. Si falta un dato, no se
  evalúa.

## Tensión en media tensión

Si el nodo informa `magnitud_tension_canonica = 'LINEA'`, se muestran las tensiones entre fases (R-S, S-T, T-R)
contra la nominal de línea. Si dice `'FASE'` o no viene, fase-neutro contra la nominal de fase. No se deduce del nivel
de tensión ([spec](../specs/done/tensiones-compuestas-mt.md)).

## Distorsión armónica

- **Tensión:** límite de 5 % por fase.
- **Corriente:** el valor se muestra solo si el backend lo marca confiable (`thd_i_fiable`). Si no, «sin dato
  fiable» y el motivo. La app no calcula esa confianza ([spec](../specs/done/thd-visualizacion-calidad-energia.md)).

## Facturas

- La distribuidora (potencia y peaje) y CAMMESA (energía) son **dos comprobantes** del mismo período, cada uno con
  sus importes ([spec](../specs/done/desacoplamiento-facturas-distribuidora-mem.md)).
- La energía **registrada** por el medidor de la distribuidora no es la **facturada**: va con su propio rótulo y no se
  suman ([spec](../specs/done/energia-registrada-edelap.md)).
- Un mes sin factura se ve en el eje como faltante; no se completa ni se oculta
  ([spec](../specs/done/facturas-planta-alfa-datos-reales.md)).
- La carga de PDF está apagada (`VITE_FEATURE_SUBIR_FACTURA`): las facturas se cargan en el repo de datos
  ([spec](../specs/done/factura-distribuidora.md)).

## Errores y registro

- **Textos de error:** los códigos del backend se traducen en `src/core/http/errores.ts`. Un código desconocido o un
  texto técnico no llega a la pantalla: va un mensaje general según el status
  ([spec](../specs/done/traduccion-codigos-error.md)).
- **Versión nueva con la app abierta:** si falla la carga de un módulo, la página se recarga una sola vez
  ([spec](../specs/done/recuperacion-errores-chunk-dinamico.md)).
- **Consola:** `logDebug` sale en desarrollo; en producción, solo con `localStorage.datamaq_debug = 'true'` (el
  prefijo cambia con la marca). Sin datos personales ([spec](../specs/done/observabilidad-logging.md)).

## Funciones apagadas

Se encienden solo con `"true"` al compilar; el motivo está en `.env.example` o en su spec.

| Variable                        | Qué enciende                          | Falta                                                                                        |
| ------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `VITE_FEATURE_VISTAS_POR_ROL`   | Vistas de técnico y de gerente        | [Rol `admin` y 403 en el backend](../specs/ui-por-rol.md)                                    |
| `VITE_FEATURE_GUIA_MCP`         | Guía para conectar Claude             | [Prueba OAuth completa](../specs/guia-conexion-mcp-oauth.md)                                 |
| `VITE_FEATURE_TUYA_NOTIFICADOR` | Tarjeta de la alarma Tuya             | Que consultar el estado no dispare la alarma (#98). «Desconectar carga» no hace nada todavía |
| `VITE_FEATURE_SUBIR_FACTURA`    | Formulario para subir facturas en PDF | Decisión del dueño                                                                           |
