import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import PlanEstadoBadge from '@/features/auth/components/PlanEstadoBadge.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('shared/ui/PlanEstadoBadge', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('sin sesión (o invitado) muestra el estado free con los días de retención', () => {
    const wrapper = mount(PlanEstadoBadge)
    expect(wrapper.text()).toBe('Plan Free — histórico de 7 días')
  })

  it('con plan PRO vigente muestra el nombre del plan', () => {
    useAuthStore().restaurarSesion({
      usuario: 'agustin',
      rol: 'admin',
      plan_nombre: 'PRO',
      modo_free: false,
      retention_days: 365,
      notificaciones_habilitadas: true,
    })

    const wrapper = mount(PlanEstadoBadge)
    expect(wrapper.text()).toBe('Plan PRO')
  })

  it('respeta los días de retención efectivos aunque no sean el default', () => {
    useAuthStore().restaurarSesion({
      usuario: 'op',
      rol: 'operador',
      modo_free: true,
      retention_days: 30,
    })

    const wrapper = mount(PlanEstadoBadge)
    expect(wrapper.text()).toBe('Plan Free — histórico de 30 días')
  })

  it('una organización cooperativa no ve "Plan Free" (su retención real es ilimitada, no 7 días)', () => {
    useAuthStore().restaurarSesion({
      usuario: 'coop-admin',
      rol: 'admin',
      es_cooperativa: true,
      // El backend hoy no ajusta modo_free/retention_days para cooperativas
      // (_resolver_estado_plan no considera es_cooperativa): llegan como si fuera
      // free con 7 días, que es incorrecto. El frontend no debe propagar ese dato.
      modo_free: true,
      retention_days: 7,
    })

    const wrapper = mount(PlanEstadoBadge)
    expect(wrapper.text()).toBe('Cooperativa — histórico ilimitado')
  })
})
