import { expect, test, type Page } from '@playwright/test'

import { ANCHOS, medirDesborde, violacionesGraves } from './soporte/auditoria'
import { caso, PLANTA_ID, simularApi } from './soporte/mocksApi'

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
/** El próximo mensaje pasa la charla a una persona, que contesta en un caso. */
async function simularPase(page: Page): Promise<void> {
  const mensajes = [
    mensaje('p1', 'yo', 'Esto no se pierde'),
    mensaje('p2', 'asistente', 'Te paso con una persona.'),
    mensaje('p3', 'datamaq', 'Hola, soy Ana. Ya lo estoy mirando.'),
    mensaje('p4', 'otra_persona', 'Yo estoy al lado del tablero.'),
  ]
  await page.route('**/conversaciones/v1/mensajes', (r) =>
    r.fulfill({
      status: 201,
      json: { id: 'v1', atiende: 'persona', puede_escribir: true, caso_id: 'caso-1', mensajes },
    }),
  )
  await page.route('**/api/v1/asistencia/casos/caso-1', (r) =>
    r.fulfill({ json: { ...caso, origen: 'asistente', mensajes, puede_escribir: true } }),
  )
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
    await expect(page.locator('[data-test="link-whatsapp-sidebar"]')).toBeVisible()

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

for (const { ancho, alto } of ANCHOS) {
  for (const tema of ['claro', 'oscuro'] as const) {
    test(`/asistencia es el chat, a ${ancho} px en ${tema}`, async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
      const foto = (nombre: string) =>
        page.screenshot({
          path: `${process.env.CAPTURAS_DIR ?? info.outputDir}/${ancho}-${tema}-${nombre}.png`,
        })
      await page.setViewportSize({ width: ancho, height: alto })
      await page.addInitScript((t) => localStorage.setItem('datamaq.tema', t), tema)
      await simularApi(page)
      const pedidos = await simularAsistente(page)
      await page.goto('/asistencia/conversacion?dispositivo_id=d1')
      const campo = page.getByRole('textbox')
      await expect(page.getByText('Asistente automático').first()).toBeVisible()
      await expect(botonAsistencia(page)).toHaveCount(0)
      const abajo = async () => {
        const caja = (await campo.boundingBox())!
        expect(caja.y).toBeGreaterThan(alto * 0.6)
        expect(caja.y + caja.height).toBeLessThanOrEqual(alto)
      }
      await abajo()
      await foto('inicio')
      if (ancho === 360) {
        // Con el teclado abierto queda poco alto: se achican las opciones, no se va el campo.
        await page.setViewportSize({ width: ancho, height: 400 })
        await expect
          .poll(async () => {
            const caja = (await campo.boundingBox())!
            return caja.y + caja.height
          })
          .toBeLessThanOrEqual(400)
        const lista = (await page.locator('[data-test="lista-mensajes"]').boundingBox())!
        expect(lista.height).toBeGreaterThan(90)
        await foto('teclado')
        await page.setViewportSize({ width: ancho, height: alto })
      }
      expect(await violacionesGraves(page)).toEqual([])

      await page.getByRole('button', { name: 'No llegan datos' }).click()
      await expect(page.locator('[data-mensaje="m1"]')).toBeFocused()
      expect(pedidos[0]).toMatchObject({ valor: 'op-1', contexto: { dispositivo_id: 'd1' } })
      for (const texto of ['El tablero general', 'Desde ayer', 'Sí, la luz está prendida']) {
        await campo.fill(texto)
        await campo.press('Tab')
        await page.keyboard.press('Enter')
        await expect(campo).toHaveValue('')
      }
      // Solo se desplazan los mensajes: el último y el campo quedan a la vista.
      await expect(page.locator('[data-mensaje="m7"]')).toBeInViewport()
      await abajo()
      expect(await medirDesborde(page)).toBe(0)
      expect(await violacionesGraves(page)).toEqual([])
      await foto('largo')

      await page.route('**/conversaciones/v1/mensajes', (r) =>
        r.fulfill({ status: 500, json: { detail: 'error_interno' } }),
      )
      await campo.fill('Esto no se pierde')
      await page.getByRole('button', { name: 'Enviar' }).click()
      await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible()
      await expect(campo).toHaveValue('Esto no se pierde')
      await abajo()
      expect(await violacionesGraves(page)).toEqual([])
      await foto('error')
      await page.unroute('**/conversaciones/v1/mensajes')

      // Pasa a una persona: sin opciones, y el hilo sigue en el mismo lugar.
      await simularPase(page)
      await page.getByRole('button', { name: 'Reintentar' }).click()
      await expect(page.locator('[data-test="quien-atiende"]')).toHaveText('Una persona de DataMaq')
      await expect(page.locator('[data-test="opcion"]')).toHaveCount(0)
      await expect(page.getByText('Hola, soy Ana.')).toBeInViewport()
      expect(await medirDesborde(page)).toBe(0)
      expect(await violacionesGraves(page)).toEqual([])
      await foto('persona')

      await page.getByRole('link', { name: 'Mis pedidos' }).click()
      await expect(page).toHaveURL(/pedidos\?dispositivo=d1$/)
      await expect(page.locator('[data-test="form-diagnostico"]')).toBeVisible()
      expect(await violacionesGraves(page)).toEqual([])
      await foto('pedidos')
      await page.getByRole('link', { name: 'Volver al chat' }).click()
      await expect(page.locator('[data-test="conversacion"]')).toBeVisible()
    })
  }
}

test('de una alarma al chat: el equipo a la vista y su opción primera', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
  await page.setViewportSize({ width: 360, height: 780 })
  await simularApi(page)
  await simularAsistente(page)
  const opciones = [...OPCIONES, { titulo: 'Tengo una alarma', valor: 'motivo:alarma' }]
  await page.route('**/api/v1/asistencia/inicio', (r) =>
    r.fulfill({
      json: { disponible: true, texto: 'Hola. ¿Qué te pasa?', opciones, conversacion: null },
    }),
  )
  await page.goto('/plantas/planta-alfa')
  await page.locator('[data-test="asistencia-alarma"]').click()
  await expect(page.locator('[data-test="opcion"]').first()).toHaveText('Tengo una alarma')
  await expect(page.locator('[data-test="consulta-equipo"]')).toHaveText(
    /^Consulta por (?!el equipo)/,
  )
  expect(await medirDesborde(page)).toBe(0)
  expect(await violacionesGraves(page)).toEqual([])
  await page.screenshot({
    path: `${process.env.CAPTURAS_DIR ?? info.outputDir}/360-desde-alarma.png`,
  })
})

test('de una alarma con otra conversación abierta: elegir, y seguir si ya hay una persona', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
  await page.setViewportSize({ width: 360, height: 780 })
  await simularApi(page)
  const pedidos = await simularAsistente(page)
  await page.goto('/asistencia')
  await page.getByRole('button', { name: 'No llegan datos' }).click()
  await expect(page.locator('[data-test="mensaje"]')).toHaveCount(2)

  await page.goto('/plantas/planta-alfa')
  await page.locator('[data-test="asistencia-alarma"]').click()
  const foto = (nombre: string) =>
    page.screenshot({ path: `${process.env.CAPTURAS_DIR ?? info.outputDir}/360-${nombre}.png` })
  await expect(page.getByRole('button', { name: /^Consultar por / })).toBeVisible()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  expect(await medirDesborde(page)).toBe(0)
  expect(await violacionesGraves(page)).toEqual([])
  await foto('elegir')

  await page.route(/\/asistencia\/conversaciones$/, (r) => {
    pedidos.push(r.request().postDataJSON())
    return r.fulfill({ status: 409, json: { detail: 'conversacion_con_persona' } })
  })
  await page.getByRole('button', { name: /^Consultar por / }).click()
  await page.getByRole('textbox').fill('Suena la alarma')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByRole('alert')).toContainText('Ya hay alguien de DataMaq')
  expect(pedidos.at(-1)).toMatchObject({ texto: 'Suena la alarma', nueva: true })
  expect(await violacionesGraves(page)).toEqual([])
  await foto('con-persona')
  await page.getByRole('button', { name: 'Seguir en esa conversación' }).click()
  await expect(page.getByRole('textbox')).toHaveValue('Suena la alarma')
  await expect(page.locator('[data-test="mensaje"]')).toHaveCount(2)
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
