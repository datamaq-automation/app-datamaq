import { describe, expect, it } from 'vitest'

import { SITIO_URL } from '@/shared/config/constants'

describe('shared/config/constants', () => {
  it('expone la URL del sitio institucional como constante de marca', () => {
    expect(SITIO_URL).toBe('https://datamaq.com.ar')
  })
})
