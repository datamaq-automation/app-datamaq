import {
  CLAVES_BLOQUE_CANVAS,
  ItemCanvasSchema,
  type BloqueCanvas,
  type ClaveBloqueCanvas,
  type ItemCanvas,
} from '@/core/schemas/modeloNegocio'

/**
 * PROVISORIO. Interfaz del servicio del Business Model Canvas. El adaptador real (HTTP al
 * backend) tendrá esta misma forma: la vista depende sólo de esta interfaz, así que el cambio de
 * mock a API no toca la pantalla.
 */
export interface ServicioModeloNegocio {
  /** Los 9 bloques, en el orden del canvas, aunque estén vacíos. */
  obtenerModelo(): Promise<BloqueCanvas[]>
  agregarItem(clave: ClaveBloqueCanvas, texto: string): Promise<ItemCanvas>
  editarItem(clave: ClaveBloqueCanvas, id: string, texto: string): Promise<ItemCanvas>
  eliminarItem(clave: ClaveBloqueCanvas, id: string): Promise<void>
}

/** Valida y normaliza el texto de un ítem. Lanza si queda vacío o supera el máximo. */
export function normalizarTextoItem(texto: string): string {
  return ItemCanvasSchema.shape.texto.parse(texto.trim())
}

/**
 * Adaptador mock: datos en memoria, vacíos al inicio. Cada llamada devuelve copias, así que la
 * vista no puede mutar el estado del servicio por error.
 */
export function crearServicioModeloNegocioMock(): ServicioModeloNegocio {
  const bloques = new Map<ClaveBloqueCanvas, ItemCanvas[]>(
    CLAVES_BLOQUE_CANVAS.map((clave) => [clave, []]),
  )
  let secuencia = 0

  function itemsDe(clave: ClaveBloqueCanvas): ItemCanvas[] {
    const items = bloques.get(clave)
    if (!items) throw new Error(`Bloque de canvas desconocido: ${clave}`)
    return items
  }

  return {
    async obtenerModelo() {
      return CLAVES_BLOQUE_CANVAS.map((clave) => ({
        clave,
        items: itemsDe(clave).map((i) => ({ ...i })),
      }))
    },

    async agregarItem(clave, texto) {
      const items = itemsDe(clave)
      secuencia += 1
      const item: ItemCanvas = { id: `item-${secuencia}`, texto: normalizarTextoItem(texto) }
      items.push(item)
      return { ...item }
    },

    async editarItem(clave, id, texto) {
      const item = itemsDe(clave).find((i) => i.id === id)
      if (!item) throw new Error(`Ítem no encontrado: ${id}`)
      item.texto = normalizarTextoItem(texto)
      return { ...item }
    },

    async eliminarItem(clave, id) {
      const items = itemsDe(clave)
      const indice = items.findIndex((i) => i.id === id)
      if (indice === -1) throw new Error(`Ítem no encontrado: ${id}`)
      items.splice(indice, 1)
    },
  }
}
