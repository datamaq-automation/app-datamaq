import { expect, it } from 'vitest'

// Prueba del CI: este PR no se mergea. Falla solo en GitHub.
it('falla a propósito en el CI', () => {
  expect(process.env.CI).toBeUndefined()
})
