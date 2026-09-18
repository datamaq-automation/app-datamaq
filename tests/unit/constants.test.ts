import { describe, expect, it } from 'vitest'

import {
  CONTACTO_PRIVACIDAD_EMAIL,
  LEGAL_URL,
  PRIVACIDAD_URL,
  SITIO_URL,
  TERMINOS_URL,
} from '@/shared/config/constants'

describe('shared/config/constants', () => {
  it('expone la URL del sitio institucional como constante de marca', () => {
    expect(SITIO_URL).toBe('https://datamaq.com.ar')
  })

  it('expone URLs canónicas para Términos de Servicio y Privacidad (Ley 25.326)', () => {
    expect(LEGAL_URL).toBe('https://datamaq.com.ar/legal')
    expect(TERMINOS_URL).toBe('https://datamaq.com.ar/legal#terminos')
    expect(PRIVACIDAD_URL).toBe('https://datamaq.com.ar/legal#privacidad')
    expect(CONTACTO_PRIVACIDAD_EMAIL).toBe('info@datamaq.com.ar')
  })
})
