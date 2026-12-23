// Catálogo único de errores del backend (datamaq-telemetry) → texto en español para la UI.
// El código se conserva en `ApiError.codigo` para comprobaciones programáticas; esto solo decide
// qué se muestra. Un texto técnico nunca llega a la pantalla: si no está en el catálogo, va un
// genérico según el status HTTP.

export const CODIGOS_ERROR: Readonly<Record<string, string>> = {
  alerta_no_encontrada: 'No se encontró la alerta.',
  asistente_no_disponible: 'El asistente no está disponible en este momento.',
  canal_apagado: 'Ahora no se puede escribir desde acá.',
  caso_no_encontrado: 'No se encontró el caso.',
  conversacion_cerrada: 'La conversación ya se cerró.',
  conversacion_no_encontrada: 'La conversación ya se cerró.',
  clave_envio_reutilizada: 'Ese pedido ya estaba registrado con otros datos.',
  codigo_2fa_invalido: 'El código de verificación es incorrecto.',
  codigo_invalido_o_expirado: 'El código es incorrecto o venció.',
  contrasena_debil: 'La contraseña no cumple con los requisitos de seguridad.',
  credenciales_invalidas: 'Usuario o contraseña incorrectos.',
  dispositivo_no_encontrado: 'No se encontró el dispositivo.',
  envio_codigo_no_disponible: 'No pudimos enviar el código. Intentá más tarde.',
  evento_no_encontrado: 'No se encontró el evento.',
  forbidden: 'No tenés permiso para realizar esta acción.',
  limite_de_casos: 'Llegaste al máximo de pedidos por hora.',
  limite_de_mensajes: 'Enviaste muchos mensajes seguidos.',
  maquina_no_encontrada: 'No se encontró la máquina.',
  planta_no_encontrada: 'No se encontró la planta.',
  sin_organizacion_asignada: 'Tu usuario no tiene una organización asignada.',
  setup_2fa_invalido: 'El código de configuración de 2FA es incorrecto.',
  token_mfa_invalido: 'La sesión de verificación venció. Volvé a iniciar sesión.',
  token_recuperacion_invalido: 'El enlace de recuperación no es válido o ya fue usado.',
  usuario_inactivo: 'Tu cuenta está deshabilitada.',
}

// Textos humanos que el backend envía en `detail` o `mensaje` y que sí se muestran tal cual.
export const TEXTOS_BACKEND_HUMANOS: ReadonlySet<string> = new Set([
  'Usuario no encontrado.',
  'Firma inválida.',
  'Cambio no encontrado',
  'El usuario autenticado no tiene organización asociada.',
  'Ocurrió un error interno en el servidor.',
])

const PATRON_CODIGO = /^[a-z0-9_]+$/
const PATRON_NOMBRE_EXISTENTE = /^El nombre de usuario '[^']*' ya existe\.$/

// `Gestionado por YAML: categoria_tarifaria, fases_con_ti. Estos datos…`: un dato que no se edita por API.
const PATRON_GESTIONADO = /^Gestionado por YAML: ([a-z_]+(?:, [a-z_]+)*)\./
const NOMBRES_CAMPO: Readonly<Record<string, string>> = {
  categoria_tarifaria: 'la categoría tarifaria',
  fases_con_ti: 'las fases con TI',
  tipo_instalacion: 'el uso',
  ubicacion_tag: 'la ubicación',
}

export const MENSAJE_TIMEOUT =
  'No pudimos cargar los datos a tiempo. Verificá tu conexión e intentá de nuevo.'
export const MENSAJE_SIN_CONEXION =
  'No pudimos conectar con el servidor. Verificá tu conexión e intentá de nuevo.'

export function mensajeGenericoPorStatus(status: number | undefined): string {
  if (status === undefined) return MENSAJE_SIN_CONEXION
  if (status === 400) return 'La solicitud no es válida.'
  if (status === 401) return 'Tu sesión venció. Volvé a iniciar sesión.'
  if (status === 403) return 'No tenés permiso para realizar esta acción.'
  if (status === 404) return 'No se encontró el recurso solicitado.'
  if (status === 409) return 'La operación no se puede completar en el estado actual.'
  if (status === 422) return 'Datos de entrada inválidos'
  if (status === 429) return 'Demasiadas solicitudes. Esperá unos minutos y volvé a intentar.'
  if (status >= 500) return 'Ocurrió un error en el servidor'
  return 'No se pudo completar la operación. Intentá de nuevo.'
}

export interface ErrorTraducido {
  mensaje: string
  codigo: string | undefined
}

/** Traduce el texto de error que devuelve el backend (`detail` o `mensaje`) a lo que ve el usuario. */
export function traducirErrorBackend(texto: string, status: number | undefined): ErrorTraducido {
  if (PATRON_CODIGO.test(texto)) {
    const mensaje = Object.hasOwn(CODIGOS_ERROR, texto)
      ? CODIGOS_ERROR[texto]!
      : mensajeGenericoPorStatus(status)
    return { mensaje, codigo: texto }
  }
  if (TEXTOS_BACKEND_HUMANOS.has(texto) || PATRON_NOMBRE_EXISTENTE.test(texto)) {
    return { mensaje: texto, codigo: undefined }
  }
  const gestionados = PATRON_GESTIONADO.exec(texto)?.[1]
  if (gestionados) {
    const campos = gestionados.split(', ').map((campo) => NOMBRES_CAMPO[campo] ?? 'otro dato')
    const lista = [...new Set(campos)].join(', ')
    return {
      mensaje: `Hay datos que no se editan desde acá porque los administra DataMaq: ${lista}.`,
      codigo: undefined,
    }
  }
  return { mensaje: mensajeGenericoPorStatus(status), codigo: undefined }
}
