import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import AppBuzonNotificaciones from '@/app/components/AppBuzonNotificaciones.vue'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { alertaValida } from '../fixtures'

async function abrir() {
  const w = mount(AppBuzonNotificaciones)
  await w.get('[data-test="boton-notificaciones"]').trigger('click')
  return w
}

describe('AppBuzonNotificaciones', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('en una alarma de TI pide no abrir el tablero, una sola vez', async () => {
    const base = { ...alertaValida, tipo_alerta: 'TI_INVERTIDO', esta_resuelta: false }
    const aviso =
      'Si se repite, avisanos. No abras el tablero: eso lo hace solo personal electricista habilitado.'
    for (const mensaje of ['Posible inversión.', `Posible inversión. ${aviso}`]) {
      useAlertasStore().items = [{ ...base, mensaje }]
      const w = await abrir()
      expect(w.text().split(aviso)).toHaveLength(2)
      // Se lee entero: cortado, el aviso no llega.
      expect(w.find('.truncate').exists()).toBe(false)
    }
  })
})
