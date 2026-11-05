import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { MeResponseSchema } from '@/core/schemas/auth'
import { sesionExpirada } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'

function respuesta(token = 'jwt-token', expiraEn = '2099-01-01T00:00:00Z') {
  return { token, expira_en: expiraEn }
}

describe('core/types/auth — sesionExpirada', () => {
  it('indica sesión vigente y expirada según marca de tiempo', () => {
    const sesion = { usuario: 'op', rol: null, expiraEnMs: 200 }
    expect(sesionExpirada(sesion, 100)).toBe(false)
    expect(sesionExpirada(sesion, 200)).toBe(true)
    expect(sesionExpirada(sesion, 300)).toBe(true)
  })

  it('no expira cuando expiraEnMs es null (sesión restaurada)', () => {
    const sesion = { usuario: 'op', rol: null, expiraEnMs: null }
    expect(sesionExpirada(sesion, 100)).toBe(false)
  })
})

describe('features/auth/stores/authStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inicia sesión y guarda usuario/expiraEnMs en memoria con rol null (sin token ni sessionStorage)', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador@planta.local', respuesta())
    expect(store.estaAutenticado).toBe(true)
    expect(store.usuario).toBe('operador@planta.local')
    expect(store.rol).toBeNull()
  })

  it('una cuenta con rol retirado (invitado) no deja sesión y deja el aviso de cierre', () => {
    const store = useAuthStore()
    const me = MeResponseSchema.parse({ usuario: 'cuenta_vieja', rol: 'invitado_global' })
    store.restaurarSesion(me, null)
    expect(store.sesion).toBeNull()
    expect(store.estaAutenticado).toBe(false)
    expect(store.puedeEscribir).toBe(false)
    expect(store.esAdmin).toBe(false)
    expect(store.esSuperAdmin).toBe(false)
    expect(store.avisoCierre).toBe('rol_retirado')
  })

  it('un rol auditor retirado cierra la sesión con aviso, igual que invitado (#122)', () => {
    const store = useAuthStore()
    store.restaurarSesion(MeResponseSchema.parse({ usuario: 'a', rol: 'auditor' }), null)
    expect(store.estaAutenticado).toBe(false)
    expect(store.avisoCierre).toBe('rol_retirado')
  })

  it('solo_lectura inicia sesión vigente sin aviso y sin permisos de escritura ni admin (#123)', () => {
    const store = useAuthStore()
    store.restaurarSesion(MeResponseSchema.parse({ usuario: 'lector', rol: 'solo_lectura' }), null)
    expect(store.estaAutenticado).toBe(true)
    expect(store.avisoCierre).toBeNull()
    expect(store.rol).toBe('solo_lectura')
    expect(store.puedeEscribir).toBe(false)
    expect(store.esAdmin).toBe(false)
    expect(store.esSuperAdmin).toBe(false)
  })

  it('consumirAvisoCierre devuelve el aviso una sola vez', () => {
    const store = useAuthStore()
    store.restaurarSesion(MeResponseSchema.parse({ usuario: 'c', rol: 'invitado' }), null)
    expect(store.consumirAvisoCierre()).toBe('rol_retirado')
    expect(store.consumirAvisoCierre()).toBeNull()
    expect(store.avisoCierre).toBeNull()
  })

  it('un rol vigente no deja aviso de cierre', () => {
    const store = useAuthStore()
    store.restaurarSesion(MeResponseSchema.parse({ usuario: 'op', rol: 'operador' }), null)
    expect(store.estaAutenticado).toBe(true)
    expect(store.avisoCierre).toBeNull()
  })

  it('estaAutenticado es true con sesión vigente', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador', respuesta('t', '2099-01-01T00:00:00Z'))
    expect(store.estaAutenticado).toBe(true)
  })

  it('estaAutenticado es false con sesión expirada', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador', respuesta('t', '2000-01-01T00:00:00Z'))
    expect(store.estaAutenticado).toBe(false)
  })

  it('cierra sesión y limpia memoria sin tocar sessionStorage', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador', respuesta())
    store.cerrarSesion()
    expect(store.estaAutenticado).toBe(false)
    expect(store.usuario).toBeNull()
    expect(store.rol).toBeNull()
  })

  it('restaura sesión con usuario y rol sin marca de expiración local', () => {
    const store = useAuthStore()
    store.restaurarSesion({ usuario: 'operador@planta.local', rol: 'operador' })
    expect(store.estaAutenticado).toBe(true)
    expect(store.usuario).toBe('operador@planta.local')
    expect(store.rol).toBe('operador')
  })

  it('evalúa getters de permisos según jerarquía de roles', () => {
    const store = useAuthStore()
    expect(store.puedeEscribir).toBe(false)
    expect(store.esAdmin).toBe(false)
    expect(store.esSuperAdmin).toBe(false)

    store.restaurarSesion({ usuario: 'super', rol: 'superadmin' })
    expect(store.puedeEscribir).toBe(true)
    expect(store.esAdmin).toBe(true)
    expect(store.esSuperAdmin).toBe(true)

    store.restaurarSesion({ usuario: 'adm', rol: 'admin' })
    expect(store.puedeEscribir).toBe(true)
    expect(store.esAdmin).toBe(true)
    expect(store.esSuperAdmin).toBe(false)

    store.restaurarSesion({ usuario: 'op', rol: 'operador' })
    expect(store.puedeEscribir).toBe(true)
    expect(store.esAdmin).toBe(false)
    expect(store.esSuperAdmin).toBe(false)
  })

  it('gestiona el flujo de mfaPendiente y cancelacion', () => {
    const store = useAuthStore()
    expect(store.requiere2FA).toBe(false)
    expect(store.mfaPendiente).toBeNull()

    store.setMfaPendiente('contacto@datamaq.com.ar', 'mfa-jwt-token')
    expect(store.requiere2FA).toBe(true)
    expect(store.mfaPendiente).toEqual({
      usuario: 'contacto@datamaq.com.ar',
      mfaToken: 'mfa-jwt-token',
    })

    store.cancelarMfa()
    expect(store.requiere2FA).toBe(false)
    expect(store.mfaPendiente).toBeNull()
  })

  it('gestiona totpHabilitado en la sesión y mediante setTotpHabilitado', () => {
    const store = useAuthStore()
    expect(store.totpHabilitado).toBe(false)

    store.restaurarSesion({
      usuario: 'contacto@datamaq.com.ar',
      rol: 'superadmin',
      totp_enabled: true,
    })
    expect(store.totpHabilitado).toBe(true)

    store.setTotpHabilitado(false)
    expect(store.totpHabilitado).toBe(false)

    store.setTotpHabilitado(true)
    expect(store.totpHabilitado).toBe(true)
  })

  it('sin sesión, el estado de plan cae a los defaults de free', () => {
    const store = useAuthStore()
    expect(store.modoFree).toBe(true)
    expect(store.planNombre).toBeNull()
    expect(store.retentionDays).toBe(7)
    expect(store.notificacionesHabilitadas).toBe(false)
  })

  it('restaura el estado de plan PRO desde /me', () => {
    const store = useAuthStore()
    store.restaurarSesion({
      usuario: 'contacto@datamaq.com.ar',
      rol: 'admin',
      plan_nombre: 'PRO',
      modo_free: false,
      retention_days: 365,
      notificaciones_habilitadas: true,
    })

    expect(store.modoFree).toBe(false)
    expect(store.planNombre).toBe('PRO')
    expect(store.retentionDays).toBe(365)
    expect(store.notificacionesHabilitadas).toBe(true)
  })

  it('restaura el estado de plan free cuando /me no manda campos de plan (backend viejo)', () => {
    const store = useAuthStore()
    store.restaurarSesion({ usuario: 'op', rol: 'operador' })

    expect(store.modoFree).toBe(true)
    expect(store.planNombre).toBeNull()
    expect(store.retentionDays).toBe(7)
    expect(store.notificacionesHabilitadas).toBe(false)
  })

  it('una sesión sin dato de plan (que no llama a /me) se trata como free', () => {
    const store = useAuthStore()
    store.restaurarSesion({ usuario: 'operador1', rol: 'operador' })

    expect(store.modoFree).toBe(true)
    expect(store.notificacionesHabilitadas).toBe(false)
  })

  it('esCooperativa cae a false sin sesión o cuando /me no manda el campo (backend viejo)', () => {
    const store = useAuthStore()
    expect(store.esCooperativa).toBe(false)

    store.restaurarSesion({ usuario: 'admin', rol: 'admin' })
    expect(store.esCooperativa).toBe(false)
  })

  it('restaura esCooperativa=true desde /me para una organización cooperativa', () => {
    const store = useAuthStore()
    store.restaurarSesion({ usuario: 'coop-admin', rol: 'admin', es_cooperativa: true })
    expect(store.esCooperativa).toBe(true)
  })

  it('restaura esCooperativa=false desde /me para una organización no cooperativa', () => {
    const store = useAuthStore()
    store.restaurarSesion({ usuario: 'empresa-admin', rol: 'admin', es_cooperativa: false })
    expect(store.esCooperativa).toBe(false)
  })
})
