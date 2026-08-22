import { test, expect } from '@playwright/test'

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 780 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
]

for (const viewport of VIEWPORTS) {
  test.describe(`Responsive en ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    test('login no tiene scroll vertical', async ({ page }) => {
      await page.goto('/login')
      const tieneScroll = await page.evaluate(
        () => document.documentElement.scrollHeight > window.innerHeight,
      )
      expect(tieneScroll).toBe(false)
    })

    test('dashboard no desborda horizontalmente', async ({ page }) => {
      await page.goto('/')
      const desborda = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(desborda).toBe(false)
    })

    test('tabla de dispositivos tiene scroll horizontal', async ({ page }) => {
      await page.goto('/dispositivos')
      const tabla = page.locator('.overflow-x-auto')
      await expect(tabla).toBeVisible()
    })
  })
}
