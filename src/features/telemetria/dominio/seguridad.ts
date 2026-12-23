/**
 * Adentro del tablero están los transformadores de corriente (TI): abrir su secundario con carga genera
 * tensiones peligrosas. Ningún texto le pide al cliente una acción ahí (#327).
 * `tests/unit/textosSinTablero.test.ts` lo comprueba.
 */
export const AVISO_TABLERO =
  'No abras el tablero: eso lo hace solo personal electricista habilitado.'
