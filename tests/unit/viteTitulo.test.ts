import { describe, expect, it } from 'vitest'

import { PLACEHOLDER_TITULO, inyectarTituloDeMarca } from '../../vite.titulo'

describe('inyectarTituloDeMarca', () => {
  it('reemplaza el placeholder del <title> por el nombre corto de la marca vigente', () => {
    const plugin = inyectarTituloDeMarca('SYNCO')
    const html = `<html><head><title>${PLACEHOLDER_TITULO}</title></head></html>`
    const transformIndexHtml = plugin.transformIndexHtml as (html: string) => string

    expect(transformIndexHtml(html)).toBe(
      '<html><head><title>SYNCO — Telemetría Industrial</title></head></html>',
    )
  })

  it('build comercial (default) produce el título de DataMaq', () => {
    const plugin = inyectarTituloDeMarca('DataMaq')
    const html = `<title>${PLACEHOLDER_TITULO}</title>`
    const transformIndexHtml = plugin.transformIndexHtml as (html: string) => string

    expect(transformIndexHtml(html)).toBe('<title>DataMaq — Telemetría Industrial</title>')
  })
})
