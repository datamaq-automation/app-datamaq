export {
  resolverUrlWebSocket,
  WebSocketClient,
  desconectarTodosLosWebSockets,
  contarSocketsActivos,
  type EscuchadorMensaje,
  type EscuchadorEstado,
} from '@/core/services/websocket/cliente'
export { normalizarLecturaInstantanea } from '@/core/services/websocket/normalizadores'
export {
  parsearMensajeInst,
  extraerDeviceIdDeTopic,
  extraerSubtopico,
  type ResultadoParseoInst,
} from '@/core/services/websocket/parseo'
