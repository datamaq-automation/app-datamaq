import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useKioskStore } from '@/features/kiosk/stores/kioskStore'

describe('features/kiosk/stores/kioskStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  it('inicializa con valores por defecto', () => {
    const store = useKioskStore()
    expect(store.modoKioskActivo).toBe(false)
    expect(store.intervaloRotacionSegundos).toBe(30)
    expect(store.vistaActivaIndex).toBe(0)
    expect(store.vistasDisponibles).toContain('/dashboard')
  })

  it('activa y desactiva el modo kiosk', () => {
    const store = useKioskStore()
    store.activarModoKiosk()
    expect(store.modoKioskActivo).toBe(true)

    store.desactivarModoKiosk()
    expect(store.modoKioskActivo).toBe(false)
  })

  it('rotarVista avanza cíclicamente por las vistas configuradas', () => {
    const store = useKioskStore()
    store.vistasDisponibles = ['/dashboard', '/cargas', '/unifilar']

    expect(store.vistaActual).toBe('/dashboard')
    store.rotarSiguienteVista()
    expect(store.vistaActual).toBe('/cargas')
    store.rotarSiguienteVista()
    expect(store.vistaActual).toBe('/unifilar')
    store.rotarSiguienteVista()
    expect(store.vistaActual).toBe('/dashboard')
  })
})
