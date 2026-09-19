import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SgeRoleGuideCard from '@/features/telemetria/components/SgeRoleGuideCard.vue'
import type { SgeDocArticle } from '@/core/types/sgeDocs'

describe('SgeRoleGuideCard.vue', () => {
  const articuloSinDoc: SgeDocArticle = {
    id: 'art-01',
    titulo: 'Protocolo de Operación Test',
    categoria: 'operacion',
    rolesPermitidos: ['operador'],
    resumen: 'Resumen descriptivo del procedimiento.',
    puntosClave: ['Punto 1', 'Punto 2'],
    accionesInmediatas: ['Accion inmediata 1'],
    referenciaIso: 'Cláusula 8.1',
  }

  const articuloConDoc: SgeDocArticle = {
    ...articuloSinDoc,
    id: 'art-02',
    documentoUrl: '/archivos/sge/informe.pdf',
  }

  it('renderiza título, categoría, referencia ISO y acciones', () => {
    const wrapper = mount(SgeRoleGuideCard, {
      props: { articulo: articuloSinDoc },
    })

    expect(wrapper.find('[data-test="sge-card-articulo"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Protocolo de Operación Test')
    expect(wrapper.text()).toContain('OPERACION')
    expect(wrapper.text()).toContain('Cláusula 8.1')
    expect(wrapper.text()).toContain('Accion inmediata 1')
    expect(wrapper.find('[data-test="link-documento-sge"]').exists()).toBe(false)
  })

  it('renderiza enlace al documento oficial cuando documentoUrl está presente', () => {
    const wrapper = mount(SgeRoleGuideCard, {
      props: { articulo: articuloConDoc },
    })

    const linkDoc = wrapper.find('[data-test="link-documento-sge"]')
    expect(linkDoc.exists()).toBe(true)
    expect(linkDoc.attributes('href')).toBe('/archivos/sge/informe.pdf')
    expect(linkDoc.attributes('target')).toBe('_blank')
    expect(linkDoc.text()).toContain('Descargar Informe / Documento Oficial (PDF)')
  })

  it('muestra badge de acreditada cuando completada es true', () => {
    const wrapper = mount(SgeRoleGuideCard, {
      props: { articulo: articuloSinDoc, completada: true },
    })
    expect(wrapper.find('[data-test="badge-capacitacion-completada"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="btn-firmar-acuse"]').exists()).toBe(false)
  })

  it('muestra botón y emite evento firmar-acuse al hacer clic', async () => {
    const wrapper = mount(SgeRoleGuideCard, {
      props: { articulo: articuloSinDoc, completada: false },
    })
    const btn = wrapper.find('[data-test="btn-firmar-acuse"]')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')
    expect(wrapper.emitted('firmar-acuse')).toBeTruthy()
    expect(wrapper.emitted('firmar-acuse')![0]).toEqual(['art-01'])
  })
})
