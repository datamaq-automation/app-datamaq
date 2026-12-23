import { describe, expect, it } from 'vitest'

import { rutaInterna } from '@/shared/utils/rutaInterna'

describe('shared/utils/rutaInterna', () => {
  it.each([
    '/',
    '/dispositivos',
    '/asistencia/casos/caso-1',
    '/oauth/authorize?client_id=claude-ai&redirect_uri=https%3A%2F%2Fclaude.ai%2Fcb&state=x',
    '/oauth/authorize?redirect_uri=https://claude.ai/cb',
  ])('acepta %s', (ruta) => expect(rutaInterna(ruta)).toBe(ruta))

  it.each([
    '//otro-sitio.test',
    '/\\otro-sitio.test',
    '/\t/otro-sitio.test',
    '/..//otro-sitio.test',
    '//',
    'https://otro-sitio.test',
    'javascript:alert(1)',
    'dispositivos',
    '',
    undefined,
    null,
    ['/dispositivos', '//otro-sitio.test'],
  ])('rechaza %j', (valor) => expect(rutaInterna(valor)).toBeNull())
})
