import { describe, it, expect } from 'vitest'
import { cursoOnboardingEconomico } from '@/features/aprendizaje/content/cursoOnboardingEconomico'
import { CursoOnboardingSchema } from '@/features/aprendizaje/schemas/cursoOnboarding'
import { router } from '@/app/router'

describe('features/aprendizaje/content/cursoOnboardingEconomico', () => {
  it('cumple el schema y tiene los módulos C1–C6 en orden', () => {
    expect(CursoOnboardingSchema.safeParse(cursoOnboardingEconomico).success).toBe(true)
    expect(cursoOnboardingEconomico.modulos.map((m) => m.id)).toEqual([
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
    ])
  })

  it('cada enlace de pantalla apunta a una ruta registrada en el router', () => {
    const nombres = new Set(router.getRoutes().map((r) => r.name))
    for (const modulo of cursoOnboardingEconomico.modulos) {
      for (const enlace of modulo.dondeLoVes) {
        expect(nombres.has(enlace.ruta), `${modulo.id} → ${enlace.ruta}`).toBe(true)
      }
    }
  })

  it('C2 y C3 usan la acometida y tienen texto de respaldo (D6)', () => {
    for (const id of ['C2', 'C3']) {
      const modulo = cursoOnboardingEconomico.modulos.find((m) => m.id === id)
      const nodo = modulo?.dondeLoVes.find((e) => e.ruta === 'dashboard-nodo')
      expect(nodo?.nodo).toBe('acometida')
      expect(nodo?.sinDatos).toBeTruthy()
    }
  })

  it('C5 y la línea base de C6 no enlazan a pantallas inexistentes (D6)', () => {
    const c5 = cursoOnboardingEconomico.modulos.find((m) => m.id === 'C5')
    const c6 = cursoOnboardingEconomico.modulos.find((m) => m.id === 'C6')
    expect(c5?.dondeLoVes).toEqual([])
    expect(c5?.notaSinPantalla).toBeTruthy()
    expect(c6?.notaSinPantalla).toMatch(/línea base/i)
  })

  it('todo ejemplo lleva el rótulo "Ejemplo ilustrativo" (D4)', () => {
    for (const modulo of cursoOnboardingEconomico.modulos) {
      if (modulo.ejemplo) expect(modulo.ejemplo.rotulo).toBe('Ejemplo ilustrativo')
    }
  })

  it('ninguna oración que mencione EDELAP cita una resolución ENRE (D5)', () => {
    for (const modulo of cursoOnboardingEconomico.modulos) {
      const textos = Object.values(modulo).map((v) =>
        typeof v === 'string' ? v : JSON.stringify(v ?? ''),
      )
      for (const oracion of textos.join('. ').split('.')) {
        if (oracion.includes('EDELAP')) expect(oracion).not.toMatch(/ENRE/)
      }
    }
  })
})

describe('C3: franjas de energía y de potencia (corrección del padre)', () => {
  const c3 = cursoOnboardingEconomico.modulos.find((m) => m.id === 'C3')

  it('distingue energía en tres franjas y potencia en dos', () => {
    expect(c3?.concepto).toMatch(/potencia \(kW\) se cobra en dos franjas/)
    expect(c3?.concepto).toMatch(/energía \(kWh\) se cobra en tres: punta, resto y valle/)
  })

  it('la tarea apunta a la franja de valle, no a "fuera de punta"', () => {
    expect(c3?.tarea).toMatch(/valle/)
    expect(c3?.tarea).not.toMatch(/fuera de punta/)
  })
})
