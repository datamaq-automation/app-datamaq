import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/shared/config/marca', () => {
  return {
    MARCA: {
      nombreCorto: 'SYNCO',
      nombreCompleto: 'Proyecto SYNCO - Cybersyn - Sinergia Cibernética',
      sitioUrl: 'https://cybersyn.com.ar',
      emailContacto: 'contacto@datamaq.com.ar',
      emailPrivacidad: 'info@datamaq.com.ar',
      soloCooperativas: true,
    },
  }
})

import { router } from '@/app/router'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('app/router — restricción Cybersyn soloCooperativas', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    await router.push('/login')
  })

  it('permite navegación en Cybersyn si el usuario es cooperativa', async () => {
    useAuthStore().restaurarSesion({ usuario: 'coop_user', rol: 'operador', es_cooperativa: true })
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('bloquea y redirige a login con query bloqueo=no_cooperativa si la organización no es cooperativa', async () => {
    const auth = useAuthStore()
    auth.restaurarSesion({ usuario: 'empresa_privada', rol: 'operador', es_cooperativa: false })
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.bloqueo).toBe('no_cooperativa')
    expect(auth.estaAutenticado).toBe(false)
  })
})
