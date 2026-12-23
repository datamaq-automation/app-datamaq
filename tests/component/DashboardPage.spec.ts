import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => ({ params: { plantaId: 'planta-alfa' } }),
}))

import DashboardPage from '@/app/views/DashboardPage.vue'
import type { RolUsuario } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'

const DashboardView = {
  name: 'DashboardView',
  props: ['titulo', 'detalleAbierto', 'inicioEnEquipo', 'resumen'],
  template: '<div><slot name="destacado" /><slot name="pie" /></div>',
}

function montar(rol: RolUsuario) {
  useAuthStore().restaurarSesion({ usuario: 'u', rol })
  const w = mount(DashboardPage, {
    global: {
      stubs: {
        DashboardView,
        CostoEstimadoFacturaCard: { template: '<b data-test="costo" />' },
        RouterLink: { props: ['to'], template: '<a :data-ruta="to.name"><slot /></a>' },
      },
    },
  })
  return { w, vista: w.findComponent(DashboardView) }
}

describe('DashboardPage por rol', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.stubEnv('VITE_FEATURE_VISTAS_POR_ROL', 'true')
  })
  afterEach(() => vi.unstubAllEnvs())

  it('técnico: abre en el equipo, con el detalle por fase abierto y sin costos', () => {
    const { w, vista } = montar('operador')
    expect(vista.props()).toMatchObject({
      titulo: 'Dashboard',
      detalleAbierto: true,
      inicioEnEquipo: true,
      resumen: false,
    })
    expect(w.find('[data-test="costo"]').exists()).toBe(false)
  })

  it('gerente: resumen con costo y detalle técnico plegado', async () => {
    const { w, vista } = montar('admin')
    expect(vista.props()).toMatchObject({ titulo: 'Resumen', detalleAbierto: false, resumen: true })
    expect(w.find('[data-test="costo"]').exists()).toBe(true)
    expect(w.findAll('a')).toHaveLength(0)

    await w.get('[data-test="btn-plegar-detalle-tecnico"]').trigger('click')
    expect(w.findAll('a').map((a) => a.attributes('data-ruta'))).toEqual([
      'unifilar',
      'dispositivos',
    ])
    expect(localStorage.getItem('datamaq.plegado.detalle-tecnico')).toBe('abierto')
  })

  it('con la variable apagada nadie cambia de pantalla', () => {
    vi.stubEnv('VITE_FEATURE_VISTAS_POR_ROL', '')
    const { w, vista } = montar('admin')
    expect(vista.props()).toMatchObject({
      titulo: 'Dashboard',
      detalleAbierto: null,
      inicioEnEquipo: false,
      resumen: false,
    })
    expect(w.find('[data-test="costo"]').exists()).toBe(false)
  })
})
