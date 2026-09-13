import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAprendizajeStore } from '@/features/aprendizaje/stores/aprendizajeStore'

describe('features/aprendizaje/stores/aprendizajeStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inicializa con el catálogo de guías de capacitación', () => {
    const store = useAprendizajeStore()
    expect(store.guias.length).toBeGreaterThan(0)
    expect(store.guias[0]?.categoria).toBeDefined()
  })

  it('filtrarPorCategoria devuelve únicamente las guías de esa categoría', () => {
    const store = useAprendizajeStore()
    const categoria = 'normativas'
    const filtradas = store.guiasPorCategoria(categoria)
    expect(filtradas.every((g) => g.categoria === categoria)).toBe(true)
  })
})
