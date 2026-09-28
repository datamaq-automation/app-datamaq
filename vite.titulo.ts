import type { Plugin } from 'vite'

export const PLACEHOLDER_TITULO = '__APP_TITLE__'

/** Reemplaza el placeholder del <title> en index.html por el nombre del build de marca vigente. */
export function inyectarTituloDeMarca(nombreCorto: string): Plugin {
  return {
    name: 'inyectar-titulo-de-marca',
    transformIndexHtml(html) {
      return html.replace(PLACEHOLDER_TITULO, `${nombreCorto} — Telemetría Industrial`)
    },
  }
}
