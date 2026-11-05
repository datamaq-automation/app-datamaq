import { AlertaSchema } from '@/core/schemas/alerta'
import {
  Activar2FARequestSchema,
  Desactivar2FARequestSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  MeResponseSchema,
  Operacion2FAResponseSchema,
  RestablecerContrasenaRequestSchema,
  RolUsuarioSchema,
  Setup2FAResponseSchema,
  SolicitarRecuperacionRequestSchema,
  Verificar2FARequestSchema,
} from '@/core/schemas/auth'
import { DispositivoSchema } from '@/core/schemas/dispositivo'
import { PlanSchema, VisibilidadPlanSchema } from '@/core/schemas/plan'
import { PlantaSchema } from '@/core/schemas/planta'
import {
  AcumuladoEnergiaSchema,
  AnaliticaBancoCapacitoresPlantaSchema,
  AnaliticaCalidadEnergiaSchema,
  EnergiaAgregadaSchema,
  EstadoFactorPotenciaSchema,
  EstadoTensionSchema,
  LecturaInstantaneaSchema,
  MedicionFaseSchema,
  TelemetriaLatestSchema,
} from '@/core/schemas/telemetria'
import { MensajeWSSchema } from '@/core/schemas/websocket'
import {
  acumuladoEnergia,
  alertaValida,
  analiticaSinDatos,
  analiticaValida,
  dispositivoValido,
  energiaAgregadaPrimerPeriodo,
  energiaAgregadaValida,
  faseR,
  faseT,
  lecturaInstantanea,
  mensajeWS,
  planValido,
  plantaValida,
  telemetriaLatest,
} from '../fixtures'

describe('schemas Zod — contratos con datamaq-telemetry', () => {
  it('PlanSchema acepta payload válido', () => {
    expect(PlanSchema.parse(planValido)).toEqual(planValido)
  })

  it('VisibilidadPlanSchema rechaza valores inválidos', () => {
    expect(VisibilidadPlanSchema.safeParse('PUBLICO').success).toBe(true)
    expect(VisibilidadPlanSchema.safeParse('X').success).toBe(false)
  })

  it('PlanSchema rechaza visibilidad inválida', () => {
    expect(() => PlanSchema.parse({ ...planValido, visibilidad: 'X' })).toThrow()
  })

  it('PlanSchema acepta payload con precio_mensual_ars numérico', () => {
    const payload = { ...planValido, precio_mensual_ars: 25000 }
    const resultado = PlanSchema.parse(payload)
    expect(resultado.precio_mensual_ars).toBe(25000)
  })

  it('PlanSchema tolera y parsea precio_mensual_ars como string decimal (#100)', () => {
    const payload = { ...planValido, precio_mensual_ars: '25000.00' }
    const resultado = PlanSchema.parse(payload)
    expect(resultado.precio_mensual_ars).toBe(25000)
  })

  it('PlanSchema rechaza precio_mensual_ars string no numérico', () => {
    const payload = { ...planValido, precio_mensual_ars: 'invalido' }
    expect(() => PlanSchema.parse(payload)).toThrow()
  })

  it('PlantaSchema acepta payload válido y null en geolocalización', () => {
    expect(PlantaSchema.parse(plantaValida)).toEqual(plantaValida)
    expect(
      PlantaSchema.parse({ ...plantaValida, direccion: null, latitud: null, longitud: null }),
    ).toMatchObject({ direccion: null, latitud: null, longitud: null })
  })

  it('PlantaSchema rechaza organizacion_id faltante y latitud no numérica', () => {
    const { organizacion_id: _org, ...sinOrg } = plantaValida
    expect(_org).toBe('org-1')
    expect(() => PlantaSchema.parse(sinOrg)).toThrow()
    expect(() => PlantaSchema.parse({ ...plantaValida, latitud: 'x' })).toThrow()
  })

  it('DispositivoSchema acepta orden_fases null recibido del backend', () => {
    const conOrdenNulo = { ...dispositivoValido, orden_fases: null }
    expect(DispositivoSchema.parse(conOrdenNulo)).toEqual(conOrdenNulo)
  })

  it('MedicionFaseSchema acepta thd_i_fiable true, false, null o ausente', () => {
    expect(MedicionFaseSchema.parse({ ...faseR, thd_i_fiable: true }).thd_i_fiable).toBe(true)
    expect(MedicionFaseSchema.parse({ ...faseR, thd_i_fiable: false }).thd_i_fiable).toBe(false)
    expect(MedicionFaseSchema.parse({ ...faseR, thd_i_fiable: null }).thd_i_fiable).toBeNull()
    expect(MedicionFaseSchema.parse(faseR).thd_i_fiable).toBeUndefined()
    expect(() => MedicionFaseSchema.parse({ ...faseR, thd_i_fiable: 'si' })).toThrow()
  })

  it('MedicionFaseSchema acepta números y null', () => {
    expect(MedicionFaseSchema.parse(faseR)).toEqual(faseR)
    const faseNula = {
      voltage_V: null,
      current_A: null,
      net_active_power_W: null,
      net_reactive_power_VAR: null,
      net_apparent_power_VA: null,
      power_factor: null,
    }
    expect(MedicionFaseSchema.parse(faseNula)).toEqual(faseNula)
    expect(() => MedicionFaseSchema.parse({ ...faseR, voltage_V: '223' })).toThrow()
  })

  it('LecturaInstantaneaSchema acepta payload válido y rechaza fase faltante', () => {
    expect(LecturaInstantaneaSchema.parse(lecturaInstantanea)).toEqual(lecturaInstantanea)
    const { fase_t: _fase_t, ...sinFaseT } = lecturaInstantanea
    expect(_fase_t).toEqual(faseT)
    expect(() => LecturaInstantaneaSchema.parse(sinFaseT)).toThrow()
  })

  it('AcumuladoEnergiaSchema acepta payload válido y rechaza campo faltante', () => {
    expect(AcumuladoEnergiaSchema.parse(acumuladoEnergia)).toEqual(acumuladoEnergia)
    const { net_active_energy_kwh: _net, ...sinNet } = acumuladoEnergia
    expect(_net).toBe(80)
    expect(() => AcumuladoEnergiaSchema.parse(sinNet)).toThrow()
  })

  it('EnergiaAgregadaSchema acepta periodo y energia null o numérica, rechaza tipos inválidos', () => {
    expect(EnergiaAgregadaSchema.parse(energiaAgregadaPrimerPeriodo)).toEqual(
      energiaAgregadaPrimerPeriodo,
    )
    expect(EnergiaAgregadaSchema.parse(energiaAgregadaValida)).toEqual(energiaAgregadaValida)
    expect(() =>
      EnergiaAgregadaSchema.parse({ periodo: 123, energia_activa_neta_kwh: 5 }),
    ).toThrow()
    expect(() => EnergiaAgregadaSchema.parse({ periodo: '2026-09-01' })).toThrow()
    expect(() =>
      EnergiaAgregadaSchema.parse({ periodo: '2026-09-01', energia_activa_neta_kwh: '5' }),
    ).toThrow()
  })

  it('EnergiaAgregadaSchema asigna periodos_sin_datos_previos por defecto en 0 y acepta valor explícito', () => {
    const parseadoDefault = EnergiaAgregadaSchema.parse({
      periodo: '2026-09-01',
      energia_activa_neta_kwh: null,
    })
    expect(parseadoDefault.periodos_sin_datos_previos).toBe(0)

    const parseadoExplicito = EnergiaAgregadaSchema.parse({
      periodo: '2026-09-01',
      energia_activa_neta_kwh: 12.5,
      periodos_sin_datos_previos: 3,
    })
    expect(parseadoExplicito.periodos_sin_datos_previos).toBe(3)
  })

  it('TelemetriaLatestSchema acepta instantánea y energía', () => {
    expect(TelemetriaLatestSchema.parse(telemetriaLatest)).toEqual(telemetriaLatest)
  })

  it('AlertaSchema acepta payload válido y rechaza booleano inválido', () => {
    expect(AlertaSchema.parse(alertaValida)).toEqual(alertaValida)
    expect(() => AlertaSchema.parse({ ...alertaValida, esta_resuelta: 'no' })).toThrow()
  })

  it('AlertaSchema acepta campos de ingeniería (fase, valor_medido, valor_umbral, unidad, categoria, duracion_segundos, observaciones)', () => {
    const alertaEnriquecida = {
      ...alertaValida,
      fase: 'T' as const,
      valor_medido: 184.2,
      valor_umbral: 190.0,
      unidad: 'V',
      categoria: 'TENSION',
      duracion_segundos: 120.5,
      observaciones: 'Ajuste de transformador',
    }
    expect(AlertaSchema.parse(alertaEnriquecida)).toEqual(alertaEnriquecida)
  })

  it('MensajeWSSchema acepta topic/data/received_at', () => {
    expect(MensajeWSSchema.parse(mensajeWS)).toEqual(mensajeWS)
    expect(() => MensajeWSSchema.parse({ topic: 'x', received_at: 'y' })).toThrow()
  })

  it('LoginRequestSchema exige campos no vacíos', () => {
    expect(LoginRequestSchema.parse({ usuario: 'operador', contrasena: '1234' })).toEqual({
      usuario: 'operador',
      contrasena: '1234',
    })
    expect(() => LoginRequestSchema.parse({ usuario: '', contrasena: 'x' })).toThrow()
  })

  it('LoginResponseSchema valida respuesta directa o reto 2FA', () => {
    const resDirecta = LoginResponseSchema.parse({
      token: 'abc',
      expira_en: '2026-08-17T13:00:00Z',
    })
    expect(resDirecta.token).toBe('abc')
    expect(resDirecta.require_2fa).toBeFalsy()

    const res2FA = LoginResponseSchema.parse({
      require_2fa: true,
      mfa_token: 'mfa-temp-123',
    })
    expect(res2FA.require_2fa).toBe(true)
    expect(res2FA.mfa_token).toBe('mfa-temp-123')

    expect(() => LoginResponseSchema.parse({ token: '', expira_en: 'x' })).toThrow()
  })

  it('Verificar2FARequestSchema valida mfa_token, codigo y el valor por defecto de recordar_dispositivo', () => {
    expect(
      Verificar2FARequestSchema.parse({
        mfa_token: 'token-abc',
        codigo: '123456',
      }),
    ).toEqual({
      mfa_token: 'token-abc',
      codigo: '123456',
      recordar_dispositivo: false,
    })
    expect(
      Verificar2FARequestSchema.parse({
        mfa_token: 'token-abc',
        codigo: '123456',
        recordar_dispositivo: true,
      }),
    ).toEqual({
      mfa_token: 'token-abc',
      codigo: '123456',
      recordar_dispositivo: true,
    })
    expect(() => Verificar2FARequestSchema.parse({ mfa_token: '', codigo: '' })).toThrow()
  })

  it('Setup2FAResponseSchema valida uri, secret, qr_svg y backup_codes', () => {
    const datos = {
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:user?secret=JBSWY3DPEHPK3PXP',
      qr_svg: '<svg>...</svg>',
      backup_codes: ['code-1', 'code-2'],
    }
    expect(Setup2FAResponseSchema.parse(datos)).toEqual(datos)
    expect(() => Setup2FAResponseSchema.parse({ secret: '' })).toThrow()
  })

  it('Activar2FARequestSchema y Desactivar2FARequestSchema validan entradas requeridas', () => {
    expect(
      Activar2FARequestSchema.parse({
        secret: 'sec',
        codigo: '123456',
        backup_codes: ['code-1'],
      }),
    ).toEqual({
      secret: 'sec',
      codigo: '123456',
      backup_codes: ['code-1'],
    })

    expect(
      Desactivar2FARequestSchema.parse({
        contrasena: 'pass123',
        codigo: '123456',
      }),
    ).toEqual({
      contrasena: 'pass123',
      codigo: '123456',
    })

    expect(Operacion2FAResponseSchema.parse({})).toEqual({
      exito: true,
      mensaje: 'Operación exitosa',
    })
  })

  it('SolicitarRecuperacionRequestSchema y RestablecerContrasenaRequestSchema validan entradas', () => {
    expect(
      SolicitarRecuperacionRequestSchema.parse({
        usuario: 'user@datamaq.com.ar',
      }),
    ).toEqual({
      usuario: 'user@datamaq.com.ar',
    })

    expect(
      RestablecerContrasenaRequestSchema.parse({
        token: 'token-recup',
        nueva_contrasena: 'NuevaClave123!',
      }),
    ).toEqual({
      token: 'token-recup',
      nueva_contrasena: 'NuevaClave123!',
    })
  })

  it('RolUsuarioSchema acepta roles válidos y rechaza inválidos', () => {
    for (const rol of ['superadmin', 'admin', 'operador', 'solo_lectura']) {
      expect(RolUsuarioSchema.parse(rol)).toBe(rol)
    }
    expect(RolUsuarioSchema.safeParse('root').success).toBe(false)
    // Los roles de invitado se eliminaron del sistema (decisión 2026-10-15, #39).
    expect(RolUsuarioSchema.safeParse('invitado').success).toBe(false)
    expect(RolUsuarioSchema.safeParse('invitado_global').success).toBe(false)
    // El rol auditor se retiró (decisión 2026-10-31, #122).
    expect(RolUsuarioSchema.safeParse('auditor').success).toBe(false)
    expect(RolUsuarioSchema.safeParse('').success).toBe(false)
  })

  it('MeResponseSchema acepta {usuario, rol} y rechaza rol inválido o faltante', () => {
    expect(MeResponseSchema.parse({ usuario: 'operador', rol: 'operador' })).toEqual({
      usuario: 'operador',
      rol: 'operador',
      rolRetirado: false,
      totp_enabled: false,
    })
    expect(
      MeResponseSchema.parse({
        usuario: 'admin_master',
        rol: 'superadmin',
        totp_enabled: true,
      }),
    ).toEqual({
      usuario: 'admin_master',
      rol: 'superadmin',
      rolRetirado: false,
      totp_enabled: true,
    })
    expect(
      MeResponseSchema.parse({
        id: 1,
        username: 'contacto@datamaq.com.ar',
        role: 'admin',
        nombre: 'Agustín',
        apellido: 'González',
        organization_id: 1,
        totp_enabled: true,
      }),
    ).toEqual({
      id: 1,
      usuario: 'contacto@datamaq.com.ar',
      rol: 'admin',
      rolRetirado: false,
      nombre: 'Agustín',
      apellido: 'González',
      organization_id: 1,
      totp_enabled: true,
    })
    expect(() => MeResponseSchema.parse({ usuario: 'operador' })).toThrow()
  })

  it('MeResponseSchema acepta solo_lectura como rol vigente (sin rolRetirado) (#123)', () => {
    const me = MeResponseSchema.parse({ usuario: 'lector', rol: 'solo_lectura' })
    expect(me.rol).toBe('solo_lectura')
    expect(me.rolRetirado).toBe(false)
  })

  it('MeResponseSchema tolera roles desconocidos y los trata como sin rol (null) con rolRetirado', () => {
    for (const rol of ['invitado', 'invitado_global', 'root', 'auditor']) {
      const me = MeResponseSchema.parse({ usuario: 'cuenta_vieja', rol })
      expect(me.rol).toBeNull()
      expect(me.rolRetirado).toBe(true)
    }
  })

  it('MeResponseSchema acepta es_cooperativa boolean y rechaza tipos no booleanos', () => {
    expect(MeResponseSchema.parse({ usuario: 'coop', rol: 'admin', es_cooperativa: true })).toEqual(
      {
        usuario: 'coop',
        rol: 'admin',
        rolRetirado: false,
        totp_enabled: false,
        es_cooperativa: true,
      },
    )
    expect(
      MeResponseSchema.parse({ usuario: 'empresa', rol: 'admin', es_cooperativa: false }),
    ).toEqual({
      usuario: 'empresa',
      rol: 'admin',
      rolRetirado: false,
      totp_enabled: false,
      es_cooperativa: false,
    })
    expect(MeResponseSchema.parse({ usuario: 'operador', rol: 'operador' })).toEqual({
      usuario: 'operador',
      rol: 'operador',
      rolRetirado: false,
      totp_enabled: false,
    })
    expect(() =>
      MeResponseSchema.parse({ usuario: 'operador', rol: 'operador', es_cooperativa: 'true' }),
    ).toThrow()
  })

  it('AnaliticaCalidadEnergiaSchema valida el DTO de analítica del backend', () => {
    expect(AnaliticaCalidadEnergiaSchema.parse(analiticaValida)).toEqual(analiticaValida)
    expect(EstadoFactorPotenciaSchema.parse('OPTIMO')).toBe('OPTIMO')
    expect(EstadoFactorPotenciaSchema.parse('ADVERTENCIA')).toBe('ADVERTENCIA')
    expect(EstadoFactorPotenciaSchema.parse('PENALIZADO')).toBe('PENALIZADO')

    expect(EstadoTensionSchema.parse('NORMAL')).toBe('NORMAL')
    expect(EstadoTensionSchema.parse('SUBTENSION')).toBe('SUBTENSION')
    expect(EstadoTensionSchema.parse('SOBRETENSION')).toBe('SOBRETENSION')
  })

  it('acepta SIN_DATOS: la abstención explícita del backend cuando no hay medición', () => {
    expect(AnaliticaCalidadEnergiaSchema.parse(analiticaSinDatos)).toEqual(analiticaSinDatos)
    expect(EstadoFactorPotenciaSchema.parse('SIN_DATOS')).toBe('SIN_DATOS')
    expect(EstadoTensionSchema.parse('SIN_DATOS')).toBe('SIN_DATOS')
  })

  it('degrada estados desconocidos a SIN_DATOS en vez de tumbar la lectura completa', () => {
    expect(EstadoFactorPotenciaSchema.parse('FUTURO_DESCONOCIDO')).toBe('SIN_DATOS')
    expect(EstadoTensionSchema.parse('ALERTA')).toBe('SIN_DATOS')

    // Lo importante: la lectura entera sigue parseando, no solo el enum.
    const conEstadoFuturo = { ...analiticaValida, estado_fp: 'FUTURO_DESCONOCIDO' }
    expect(AnaliticaCalidadEnergiaSchema.parse(conEstadoFuturo)).toEqual({
      ...analiticaValida,
      estado_fp: 'SIN_DATOS',
    })
  })

  it('AnaliticaBancoCapacitoresPlantaSchema valida el DTO SSOT de banco de capacitores de planta', () => {
    const dtoPlanta = {
      planta_id: 'planta-1',
      periodo_dias: 30,
      periodo_dias_analizado: 11,
      potencia_activa_promedio_kw: 258.6,
      potencia_reactiva_promedio_kvar: 24.0,
      potencia_reactiva_max_kvar: 35.0,
      fp_promedio: 0.996,
      fp_objetivo: 0.96,
      qc_necesaria_kvar: null,
      banco_comercial_sugerido_kvar: null,
      escalones_sugeridos_kvar: [],
      sobrecompensacion_sostenida: false,
      razon_no_recomendacion: 'Factor de potencia superior a 0.95 (sin penalización ENRE)',
      pendiente_30_dias: true,
      dias_faltantes: 19,
      fecha_calculo: '2026-10-01T12:00:00Z',
    }

    const resultado = AnaliticaBancoCapacitoresPlantaSchema.parse(dtoPlanta)
    expect(resultado.planta_id).toBe('planta-1')
    expect(resultado.fp_promedio).toBe(0.996)
    expect(resultado.banco_comercial_sugerido_kvar).toBeNull()
    expect(resultado.razon_no_recomendacion).toBe(
      'Factor de potencia superior a 0.95 (sin penalización ENRE)',
    )
    expect(resultado.pendiente_30_dias).toBe(true)
  })
})
