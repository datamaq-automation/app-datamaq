import { describe, expect, it } from 'vitest'

import { CODIGOS_ERROR, mensajeGenericoPorStatus, traducirErrorBackend } from '@/core/http/errores'

const CODIGOS_DEL_BACKEND = [
  'alerta_no_encontrada',
  'asistente_no_disponible',
  'canal_apagado',
  'caso_no_encontrado',
  'clave_envio_reutilizada',
  'codigo_2fa_invalido',
  'codigo_invalido_o_expirado',
  'contrasena_debil',
  'conversacion_cerrada',
  'conversacion_no_encontrada',
  'credenciales_invalidas',
  'dispositivo_no_encontrado',
  'envio_codigo_no_disponible',
  'evento_no_encontrado',
  'forbidden',
  'limite_de_casos',
  'limite_de_mensajes',
  'maquina_no_encontrada',
  'planta_no_encontrada',
  'sin_organizacion_asignada',
  'setup_2fa_invalido',
  'token_mfa_invalido',
  'token_recuperacion_invalido',
  'usuario_inactivo',
]

describe('core/http/errores — catálogo', () => {
  it.each(CODIGOS_DEL_BACKEND)('%s tiene un texto en español (no el código)', (codigo) => {
    const texto = CODIGOS_ERROR[codigo]
    expect(texto).toBeTruthy()
    expect(texto).not.toBe(codigo)
    expect(texto).not.toMatch(/^[a-z0-9_]+$/)
  })

  it('cubre todos los códigos del listado del backend', () => {
    expect(Object.keys(CODIGOS_ERROR).sort()).toEqual([...CODIGOS_DEL_BACKEND].sort())
  })
})

describe('core/http/errores — traducirErrorBackend', () => {
  it('un código conocido devuelve el texto del catálogo y conserva el código', () => {
    expect(traducirErrorBackend('maquina_no_encontrada', 404)).toEqual({
      mensaje: 'No se encontró la máquina.',
      codigo: 'maquina_no_encontrada',
    })
  })

  it('un código desconocido con forma snake_case cae al genérico por status y conserva el código', () => {
    expect(traducirErrorBackend('algo_nuevo_del_backend', 404)).toEqual({
      mensaje: 'No se encontró el recurso solicitado.',
      codigo: 'algo_nuevo_del_backend',
    })
  })

  it('dice qué datos no se editan desde la app, sin nombrar el archivo', () => {
    const texto =
      'Gestionado por YAML: categoria_tarifaria, otro_campo. Estos datos se declaran en data/organizaciones.yml.'
    expect(traducirErrorBackend(texto, 422).mensaje).toBe(
      'Hay datos que no se editan desde acá porque los administra DataMaq: la categoría tarifaria, otro dato.',
    )
  })

  it('no resuelve nombres heredados del prototipo', () => {
    for (const texto of ['constructor', '__proto__']) {
      const resultado = traducirErrorBackend(texto, 500)
      expect(resultado.mensaje).toBe('Ocurrió un error en el servidor')
      expect(resultado.codigo).toBe(texto)
    }
  })

  it('un texto humano del backend se muestra tal cual, sin código', () => {
    expect(traducirErrorBackend('Usuario no encontrado.', 404)).toEqual({
      mensaje: 'Usuario no encontrado.',
      codigo: undefined,
    })
    expect(traducirErrorBackend("El nombre de usuario 'juan' ya existe.", 409).mensaje).toBe(
      "El nombre de usuario 'juan' ya existe.",
    )
  })

  it('un texto técnico o desconocido nunca se muestra: va el genérico por status', () => {
    const técnicos = [
      'cambio_contrasena_no_disponible: falta OTP_HMAC_KEY',
      'Error al evaluar alarma: division by zero',
      'Use case no inyectado',
      'Request failed with status code 418',
    ]
    for (const texto of técnicos) {
      const resultado = traducirErrorBackend(texto, 503)
      expect(resultado.mensaje).toBe('Ocurrió un error en el servidor')
      expect(resultado.codigo).toBeUndefined()
    }
  })
})

describe('core/http/errores — mensajeGenericoPorStatus', () => {
  it.each([
    [undefined, 'No pudimos conectar con el servidor. Verificá tu conexión e intentá de nuevo.'],
    [400, 'La solicitud no es válida.'],
    [403, 'No tenés permiso para realizar esta acción.'],
    [404, 'No se encontró el recurso solicitado.'],
    [429, 'Demasiadas solicitudes. Esperá unos minutos y volvé a intentar.'],
    [503, 'Ocurrió un error en el servidor'],
    [418, 'No se pudo completar la operación. Intentá de nuevo.'],
  ])('status %s', (status, esperado) => {
    expect(mensajeGenericoPorStatus(status)).toBe(esperado)
  })
})
