import { expect, test, type Page } from '@playwright/test'

import { medirDesborde, violacionesGraves } from './soporte/auditoria'
import { PLANTA_ID, simularApi } from './soporte/mocksApi'

const DASHBOARD = '/plantas/planta-alfa'
const OPCIONES = [
  { titulo: 'No llegan datos', valor: 'op-1' },
  { titulo: 'Una medición no parece bien', valor: 'op-2' },
  { titulo: 'Hablar con una persona', valor: 'op-3' },
]
const mensaje = (id: string, autor: string, texto: string, opciones = [] as typeof OPCIONES) => ({
  id,
  autor,
  texto,
  opciones,
  creado_en: '2026-08-17T23:10:00-03:00',
  entrega: 'entregado',
})

/** Asistente simulado: contesta en el mismo envío, como el servidor. */
async function simularAsistente(page: Page): Promise<unknown[]> {
  const pedidos: unknown[] = []
  const charla = {
    id: 'v1',
    atiende: 'asistente',
    puede_escribir: true,
    caso_id: null,
    mensajes: [] as ReturnType<typeof mensaje>[],
  }
  await page.route('**/api/v1/asistencia/sin-leer', (r) => r.fulfill({ json: { casos: 0 } }))
  await page.route('**/api/v1/asistencia/casos?*', (r) => r.fulfill({ json: [] }))
  await page.route('**/api/v1/asistencia/inicio', (r) =>
    r.fulfill({
      json: {
        disponible: true,
        texto: 'Hola. ¿Qué te pasa?',
        opciones: OPCIONES,
        conversacion: charla.mensajes.length > 0 ? charla : null,
      },
    }),
  )
  await page.route('**/api/v1/asistencia/conversaciones/v1', (r) => r.fulfill({ json: charla }))
  await page.route(/\/asistencia\/conversaciones(\/v1\/mensajes)?$/, (r) => {
    const pedido = r.request().postDataJSON()
    pedidos.push(pedido)
    const elegida = OPCIONES.find((o) => o.valor === pedido.valor)
    const n = charla.mensajes.length
    charla.mensajes.push(
      mensaje(`m${n}`, 'yo', elegida?.titulo ?? pedido.texto),
      mensaje(`m${n + 1}`, 'asistente', '¿En qué equipo?', OPCIONES.slice(1)),
    )
    return r.fulfill({ status: 201, json: charla })
  })
  return pedidos
}
const botonAsistencia = (page: Page) => page.locator('[data-test="btn-asistencia"]')
const panel = (page: Page) => page.getByRole('dialog', { name: 'Asistencia técnica' })

for (const { ancho, alto } of [
  { ancho: 1024, alto: 768 },
  { ancho: 1440, alto: 900 },
]) {
  test(`panel de asistencia a ${ancho} px, con teclado`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
    await page.setViewportSize({ width: ancho, height: alto })
    await simularApi(page)
    const pedidos = await simularAsistente(page)
    let enlaces = 0
    let avisar = () => {}
    await page.routeWebSocket('**/ws/live', (ws) => {
      enlaces += 1
      avisar = () =>
        ws.send(
          JSON.stringify({
            topic: 'asistencia/conversacion',
            data: { conversacion_id: 'v1', caso_id: 'c1' },
            received_at: '2026-08-17T23:10:00-03:00',
          }),
        )
    })
    await page.goto(DASHBOARD)
    await expect(botonAsistencia(page)).toBeVisible()
    await expect(page.locator('[data-test="link-whatsapp-sidebar"]')).toHaveCount(0)

    // Al final de la página el botón no tapa ningún control.
    await page.locator('#contenido-principal').evaluate((m) => m.scrollTo(0, m.scrollHeight))
    const tapados = await page.evaluate(() => {
      const b = document.querySelector('[data-test="btn-asistencia"]')!.getBoundingClientRect()
      return [...document.querySelectorAll('main :is(a,button,input,select), footer a')]
        .map((e) => ({ e, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.bottom > b.top && r.top < b.bottom)
        .filter(({ r }) => r.right > b.left && r.left < b.right)
        .map(({ e }) => e.outerHTML.slice(0, 120))
    })
    expect(tapados).toEqual([])

    await botonAsistencia(page).focus()
    await page.keyboard.press('Enter')
    const campo = panel(page).getByRole('textbox')
    await expect(campo).toBeFocused()
    const caja = (await panel(page).boundingBox())!
    expect(caja.y).toBeGreaterThanOrEqual(0)
    expect(caja.y + caja.height).toBeLessThanOrEqual((await botonAsistencia(page).boundingBox())!.y)
    await page.screenshot({ path: info.outputPath(`${ancho}-panel.png`) })
    expect(await violacionesGraves(page)).toEqual([])

    await panel(page).getByRole('button', { name: 'No llegan datos' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-mensaje="m1"]')).toBeFocused()
    expect(pedidos).toEqual([
      { valor: 'op-1', clave_envio: expect.any(String), contexto: { planta_id: PLANTA_ID } },
    ])
    await page.screenshot({ path: info.outputPath(`${ancho}-respuesta.png`) })

    // Sin fondo que bloquee: la página se usa con el panel abierto, y el texto sobrevive.
    await campo.fill('El tablero general')
    await page.getByRole('link', { name: 'Unifilar' }).first().click()
    await expect(page).toHaveURL(/unifilar/)
    await expect(campo).toHaveValue('El tablero general')
    await expect(panel(page).locator('[data-test="mensaje"]')).toHaveCount(2)

    await campo.focus()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(botonAsistencia(page)).toBeFocused()

    // Dashboard, panel y Unifilar comparten un solo enlace, y el aviso llega con el panel cerrado.
    await page.route('**/api/v1/asistencia/sin-leer', (r) => r.fulfill({ json: { casos: 1 } }))
    avisar()
    await expect(botonAsistencia(page)).toHaveText('Asistencia · Respuesta nueva')
    expect(enlaces).toBe(1)
    expect(await medirDesborde(page)).toBe(0)
  })
}

test('teléfono: sin panel; el asistente se abre desde «Asistencia técnica»', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
  await page.setViewportSize({ width: 360, height: 780 })
  await simularApi(page)
  await simularAsistente(page)
  await page.goto('/asistencia')
  await expect(page.getByRole('link', { name: 'Hablar con el asistente' })).toBeVisible()
  await expect(page.locator('[data-test="btn-asistencia"]')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('360-asistencia.png'), fullPage: true })
  expect(await violacionesGraves(page)).toEqual([])
  await page.getByText('Prefiero completar un formulario').click()
  await expect(page.locator('[data-test="form-diagnostico"]')).toBeVisible()

  await page.getByRole('link', { name: 'Hablar con el asistente' }).click()
  await page.getByRole('button', { name: 'No llegan datos' }).click()
  await expect(page.locator('[data-mensaje="m1"]')).toBeFocused()
  await page.screenshot({ path: info.outputPath('360-chat.png'), fullPage: true })
  expect(await medirDesborde(page)).toBe(0)
  expect(await violacionesGraves(page)).toEqual([])
  await page.getByRole('link', { name: 'Volver a Asistencia técnica' }).click()
  await expect(page.getByRole('link', { name: 'Seguir la conversación' })).toBeVisible()
})

test('sin asistente (404) no hay botón ni pedidos repetidos y queda WhatsApp', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
  await page.setViewportSize({ width: 1440, height: 900 })
  await simularApi(page)
  let consultas = 0
  await page.route('**/api/v1/asistencia/inicio', (r) => {
    consultas += 1
    return r.fulfill({ status: 404, json: { detail: 'Not Found' } })
  })
  await page.goto(DASHBOARD)
  await expect(page.locator('[data-test="link-whatsapp-sidebar"]')).toBeVisible()
  await page.getByRole('link', { name: 'Asistencia técnica' }).first().click()
  await expect(page.locator('[data-test="form-diagnostico"]')).toBeVisible()
  await expect(page.locator('[data-test="abrir-asistente"]')).toHaveCount(0)
  await page.getByRole('link', { name: 'Unifilar' }).first().click()
  await expect(page.locator('[data-test="btn-asistencia"]')).toHaveCount(0)
  expect(consultas).toBe(1)
})
