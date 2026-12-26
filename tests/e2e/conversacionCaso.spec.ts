import { expect, test } from '@playwright/test'

import { medirDesborde, violacionesGraves } from './soporte/auditoria'
import { caso, simularApi } from './soporte/mocksApi'

const mensaje = (id: string, autor: string, texto: string) => ({
  id,
  autor,
  texto,
  creado_en: '2026-08-17T23:10:00-03:00',
  entrega: autor === 'yo' ? 'pendiente' : 'entregado',
})
const LARGA = `Revisá si el router está encendido. ${'https://ejemplo.test/'.repeat(8)}`

for (const ancho of [360, 1440]) {
  test(`conversación con DataMaq a ${ancho} px, con teclado`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
    await page.setViewportSize({ width: ancho, height: 600 })
    await simularApi(page)
    let avisar = () => {}
    await page.routeWebSocket('**/ws/live', (ws) => {
      avisar = () =>
        ws.send(
          JSON.stringify({
            topic: 'asistencia/conversacion',
            data: { conversacion_id: 'v1', caso_id: 'caso-1' },
            received_at: '2026-08-17T23:10:00-03:00',
          }),
        )
    })
    const mensajes = [mensaje('m1', 'datamaq', 'Hola, ya lo estamos viendo.')]
    const leidos: unknown[] = []
    let envios = 0
    const actual = () => ({ ...caso, mensajes, puede_escribir: true, respuestas_sin_leer: 1 })
    await page.route('**/api/v1/asistencia/casos/caso-1', (route) =>
      route.fulfill({ json: actual() }),
    )
    await page.route('**/api/v1/asistencia/casos/caso-1/leido', (route) => {
      leidos.push(route.request().postDataJSON())
      return route.fulfill({ status: 204 })
    })
    await page.route('**/api/v1/asistencia/casos/caso-1/mensajes', (route) => {
      envios += 1
      if (envios === 1) return route.fulfill({ status: 500, json: { detail: 'error_interno' } })
      mensajes.push(mensaje('m2', 'yo', route.request().postDataJSON().texto))
      return route.fulfill({ status: 201, json: actual() })
    })

    await page.goto('/asistencia/casos/caso-1')
    await expect(page.locator('[data-test="mensaje"]')).toHaveCount(2)
    await expect.poll(() => leidos).toEqual([{ hasta_mensaje_id: 'm1' }])

    const campo = page.getByLabel('Escribí tu mensaje')
    await campo.focus()
    await page.keyboard.type('Está encendido')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(page.getByText('No se pudo enviar.')).toBeVisible()
    await expect(campo).toHaveValue('Está encendido')
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-test="mensaje"]')).toHaveCount(3)
    await expect(page.getByText('Todavía no le llegó a DataMaq')).toBeVisible()
    await expect(campo).toHaveValue('')

    // Leyendo más arriba, llega una respuesta mientras escribe: ni el campo ni el foco se mueven.
    const lista = page.locator('[data-test="lista-mensajes"]')
    await lista.evaluate((l) => l.scrollTo(0, 0))
    await campo.focus()
    await page.keyboard.type('Otra cosa')
    const antes = await campo.boundingBox()
    mensajes.push(mensaje('m3', 'datamaq', LARGA))
    avisar()
    await expect(page.getByText('DataMaq respondió.')).toBeVisible()
    await expect(campo).toBeFocused()
    expect(await lista.evaluate((l) => l.scrollTop)).toBe(0)
    const despues = await campo.boundingBox()
    await page.screenshot({ path: info.outputPath(`${ancho}-aviso.png`) })
    expect(Math.abs(despues!.y - antes!.y)).toBeLessThanOrEqual(1)

    // El aviso se ve sin desplazarse y no tapa el campo ni «Enviar».
    const aviso = await page.getByRole('button', { name: 'Ver respuesta' }).boundingBox()
    expect(aviso!.y).toBeGreaterThanOrEqual(0)
    expect(aviso!.y + aviso!.height).toBeLessThanOrEqual(despues!.y)

    await page.getByRole('button', { name: 'Ver respuesta' }).click()
    await expect(page.locator('[data-mensaje="m3"]')).toBeFocused()
    await expect(campo).toHaveValue('Otra cosa')
    expect(await medirDesborde(page)).toBe(0)
    expect(await violacionesGraves(page)).toEqual([])
    await page.screenshot({ path: info.outputPath(`${ancho}-hilo.png`), fullPage: true })
  })
}
