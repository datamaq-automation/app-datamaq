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

const mockLogin = vi.fn()
const mockLogout = vi.fn()
const mockMe = vi.fn()
const mockEntrarInvitado = vi.fn()

vi.mock('@/core/services/auth', () => ({
  login: (...args: unknown[]) => mockLogin(...args),
  logout: (...args: unknown[]) => mockLogout(...args),
  obtenerUsuarioActual: (...args: unknown[]) => mockMe(...args),
  entrarComoInvitado: (...args: unknown[]) => mockEntrarInvitado(...args),
  verificar2FAService: vi.fn(),
  solicitarRecuperacionService: vi.fn(),
  restablecerClaveService: vi.fn(),
}))

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('features/auth/composables/useLogin — restricción Cybersyn soloCooperativas', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockLogout.mockResolvedValue(undefined)
  })

  it('rechaza login y cierra sesión si la organización no es cooperativa en Cybersyn', async () => {
    mockLogin.mockResolvedValue({ expira_en: 28800 })
    mockMe.mockResolvedValue({
      usuario: 'privado@empresa.com',
      rol: 'admin',
      es_cooperativa: false,
    })

    const { iniciarSesion, error } = useLogin()
    const ok = await iniciarSesion({
      usuario: 'privado@empresa.com',
      contrasena: 'clave123',
    })

    expect(ok).toBe(false)
    expect(error.value).toContain('Acceso exclusivo para cooperativas')
    expect(error.value).toContain('https://app.datamaq.com.ar')
    expect(useAuthStore().estaAutenticado).toBe(false)
    expect(mockPush).not.toHaveBeenCalledWith('/')
  })

  it('permite login si la organización es cooperativa en Cybersyn', async () => {
    mockLogin.mockResolvedValue({ expira_en: 28800 })
    mockMe.mockResolvedValue({
      usuario: 'coop@recuperada.org',
      rol: 'admin',
      es_cooperativa: true,
    })

    const { iniciarSesion, error } = useLogin()
    const ok = await iniciarSesion({
      usuario: 'coop@recuperada.org',
      contrasena: 'clave123',
    })

    expect(ok).toBe(true)
    expect(error.value).toBeNull()
    expect(useAuthStore().estaAutenticado).toBe(true)
    expect(mockPush).toHaveBeenCalledWith('/')
  })

  it('bloquea entrarComoInvitado en Cybersyn', async () => {
    const { entrarComoInvitado, error } = useLogin()
    const ok = await entrarComoInvitado()

    expect(ok).toBe(false)
    expect(error.value).toContain('modo invitado no está disponible')
    expect(mockEntrarInvitado).not.toHaveBeenCalled()
  })
})
