import { describe, expect, it } from 'vitest'

// #327: abrir el secundario de un TI con carga genera tensiones peligrosas. Ningún texto de la app le
// pide a quien la lee una acción adentro del tablero.
const FUENTES = import.meta.glob<string>('/src/**/*.{ts,vue}', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const ACCION =
  '(?:verific|revis|inspeccion|control|comprob|med|apret|ajust|desconect|conect|reconect|reubic|mov|gir|invert|invertí|cambi|corrig|correg|toc|abr|cerr|reemplaz|limpi)(?:ar|er|ir|á|é|í|a|e|as|ue|ues)'
const PARTE =
  '(?:TIs?|TCs?|transformador(?:es)?|secundarios?|borner(?:a|as|o|os)|tableros?|fusibles?|contactor(?:es)?|capacitores|sensor(?:es)?|conductor(?:es)?|cable(?:s|ado)?|fases?|filtros? de armónicos)'
// En la misma frase y a no más de 60 caracteres.
const PEDIDO = new RegExp(
  `(?<![\\p{L}_-])${ACCION}(?![\\p{L}_])[^.:;<>{}'"\`=()]{1,60}?(?<![\\p{L}_-])${PARTE}(?![\\p{L}_-])`,
  'giu',
)

// La misma tarea dicha con un sustantivo: vale solo si aclara quién la hace.
const TAREA =
  /(?<!electricista habilitado[^.'"`<]*)(?:verificación|inspección|revisión|medición|termografía|limpieza|reapriete|reemplazo|desconexión)(?![\p{L}_])[^.:;<>{}'"`=()]{1,60}?(?<![\p{L}_-])(?:borner(?:a|as|o|os)|tableros?|TGBT|fusibles?|contactor(?:es)?|capacitores|secundarios?)(?![\p{L}_-])(?![^.'"`<]*electricista habilitado)/giu

/** Ajuste por software en la configuración del equipo: no se toca nada físico. */
const PERMITIDOS = ['Invertir TI']

function pedidos(texto: string): string[] {
  const visible = texto
    .replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '')
    .replace(/\s+/g, ' ')
  return [...visible.matchAll(PEDIDO), ...visible.matchAll(TAREA)]
    .filter(({ index }) => !/\bno $/i.test(visible.slice(0, index)))
    .map(([frase]) => frase)
    .filter((frase) => !/electricista habilitado/i.test(frase) && !PERMITIDOS.includes(frase))
}

describe('textos sin acciones sobre el tablero (#327)', () => {
  it.each([
    'Verificar orientación física del sensor TI en la fase señalada.',
    'Canal R: Sin corriente medida. Verificar conexión del secundario del TI.',
    'Desbalance moderado (>25%): revisar distribución de cargas entre fases.',
    'Reubicar TI canal R en fase R y conectar fase T',
    'Desconectar transformadores en vacío',
    'Revisá las borneras del medidor',
    'Abrí el tablero',
    'Inspeccionar capacitores si el cos phi cae',
    'Verificación mensual de fusibles y contactores',
    'Medición de temperatura por termografía en conexiones principales del TGBT.',
  ])('detecta «%s»', (texto) => {
    expect(pedidos(texto)).not.toEqual([])
  })

  it.each([
    'No abras el tablero: eso lo hace solo personal electricista habilitado.',
    'Canal R: sin corriente medida. Si la carga está encendida, avisanos.',
    'Verificá tu conexión e intentá de nuevo.',
    'Verificación mensual de fusibles, a cargo de personal electricista habilitado.',
  ])('acepta «%s»', (texto) => {
    expect(pedidos(texto)).toEqual([])
  })

  it('ningún texto de la app pide una', () => {
    expect(Object.keys(FUENTES).length).toBeGreaterThan(100)
    const encontrados = Object.entries(FUENTES).flatMap(([archivo, texto]) =>
      pedidos(texto).map((frase) => `${archivo}: ${frase}`),
    )
    expect(encontrados).toEqual([])
  })
})
