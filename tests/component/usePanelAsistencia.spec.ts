import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { ruta } = vi.hoisted(() => ({
  ruta: { name: 'planta', params: {} as Record<string, string> },
}))
vi.mock('vue-router', () => ({ useRoute: () => ruta }))
vi.mock('@/core/services/asistencia', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/asistencia')>()),
  obtenerInicio: vi.fn(),
}))

import { usePanelAsistencia } from '@/app/composables/usePanelAsistencia'
import { obtenerInicio } from '@/core/services/asistencia'
import type { RolUsuario } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { plantaValida } from '../fixtures'

let cambiarAncho: (entra: boolean) => void
beforeEach(() => {
  setActivePinia(createPinia())
  ruta.name = 'planta'
  ruta.params = {}
  vi.mocked(obtenerInicio)
    .mockReset()
    .mockResolvedValue({ disponible: true, texto: 'Hola', opciones: [], conversacion: null })
})
afterEach(() => vi.unstubAllGlobals())

async function montar(rol: RolUsuario | null, ancho = true) {
  vi.stubGlobal('matchMedia', () => ({
    matches: ancho,
    addEventListener: (_: string, f: (e: { matches: boolean }) => void) => {
      cambiarAncho = (matches) => f({ matches })
    },
    removeEventListener: () => {},
  }))
  if (rol) useAuthStore().restaurarSesion({ usuario: 'u', rol })
  let panel!: ReturnType<typeof usePanelAsistencia>
  mount(
    defineComponent({
      setup() {
        panel = usePanelAsistencia()
        return () => null
      },
    }),
  )
  await flushPromises()
  return panel
}

describe('usePanelAsistencia', () => {
  it.each(['admin', 'operador'] as const)('%s lo ve en escritorio', async (rol) => {
    expect((await montar(rol)).panelVisible.value).toBe(true)
  })

  it.each([null, 'superadmin'] as const)('%s no lo ve ni consulta', async (rol) => {
    expect((await montar(rol)).panelVisible.value).toBe(false)
    expect(obtenerInicio).not.toHaveBeenCalled()
  })

  it('en una pantalla angosta aparece recién al ensancharla', async () => {
    const { panelVisible } = await montar('operador', false)
    expect(panelVisible.value).toBe(false)
    expect(obtenerInicio).not.toHaveBeenCalled()
    cambiarAncho(true)
    await nextTick()
    await flushPromises()
    expect(panelVisible.value).toBe(true)
  })

  it.each(['asistencia', 'asistencia-caso', 'asistencia-conversacion'])(
    'en %s no aparece: la conversación ya es la pantalla',
    async (nombre) => {
      ruta.name = nombre
      expect((await montar('operador')).panelVisible.value).toBe(false)
    },
  )

  it('el contexto lleva el id de la planta de la ruta y el equipo', async () => {
    useDispositivosStore().plantas = [{ ...plantaValida, id: 'p1', slug: 'alfa' }]
    ruta.params = { plantaId: 'alfa', dispositivoId: 'd1' }
    expect((await montar('operador')).contextoPanel.value).toEqual({
      planta_id: 'p1',
      dispositivo_id: 'd1',
    })
  })
})
