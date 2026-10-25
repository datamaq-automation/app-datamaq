<script setup lang="ts">
import { onMounted, ref } from 'vue'

import type { BloqueCanvas, ClaveBloqueCanvas } from '@/core/schemas/modeloNegocio'
import {
  crearServicioModeloNegocioMock,
  type ServicioModeloNegocio,
} from '@/core/services/modeloNegocio'
import BloqueCanvasCard from '@/features/modelo-negocio/components/BloqueCanvasCard.vue'
import { TITULOS_BLOQUE_CANVAS } from '@/features/modelo-negocio/dominio/titulosBloques'

const props = defineProps<{
  /** Servicio inyectable (tests). Por defecto, el adaptador mock provisorio. */
  servicio?: ServicioModeloNegocio
}>()

// Instancia por defecto compartida por la app mientras el backend no expone el contrato.
const servicioPorDefecto = crearServicioModeloNegocioMock()
const servicio = props.servicio ?? servicioPorDefecto

const bloques = ref<BloqueCanvas[]>([])
const cargando = ref(true)
const errorCarga = ref<string | null>(null)
const errores = ref<Partial<Record<ClaveBloqueCanvas, string>>>({})

async function refrescar(): Promise<void> {
  bloques.value = await servicio.obtenerModelo()
}

onMounted(async () => {
  try {
    await refrescar()
  } catch {
    errorCarga.value = 'No se pudo cargar el modelo de negocio.'
  } finally {
    cargando.value = false
  }
})

async function operar(
  clave: ClaveBloqueCanvas,
  mensajeError: string,
  operacion: () => Promise<unknown>,
): Promise<void> {
  delete errores.value[clave]
  try {
    await operacion()
    await refrescar()
  } catch {
    errores.value[clave] = mensajeError
  }
}

const MENSAJE_TEXTO_INVALIDO = 'El texto debe tener entre 1 y 500 caracteres.'

function agregar(clave: ClaveBloqueCanvas, texto: string): void {
  void operar(clave, MENSAJE_TEXTO_INVALIDO, () => servicio.agregarItem(clave, texto))
}

function editar(clave: ClaveBloqueCanvas, id: string, texto: string): void {
  void operar(clave, MENSAJE_TEXTO_INVALIDO, () => servicio.editarItem(clave, id, texto))
}

function eliminar(clave: ClaveBloqueCanvas, id: string): void {
  void operar(clave, 'No se pudo eliminar el ítem. Intentá de nuevo.', () =>
    servicio.eliminarItem(clave, id),
  )
}
</script>

<template>
  <div class="flex flex-col gap-4 p-4 sm:p-6">
    <header>
      <h1 class="text-lg font-semibold text-dm-text-0">Modelo de negocio</h1>
      <p class="text-xs text-dm-text-muted">
        Los nueve bloques del Business Model Canvas. Empiezan vacíos: agregá, editá o eliminá ítems
        en cada bloque.
      </p>
    </header>

    <p v-if="cargando" role="status" class="text-xs text-dm-text-muted">Cargando…</p>
    <p v-else-if="errorCarga" role="alert" class="text-xs text-red-400">{{ errorCarga }}</p>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <BloqueCanvasCard
        v-for="bloque in bloques"
        :key="bloque.clave"
        :bloque="bloque"
        :titulo="TITULOS_BLOQUE_CANVAS[bloque.clave]"
        :error="errores[bloque.clave] ?? null"
        @agregar="(texto) => agregar(bloque.clave, texto)"
        @editar="(id, texto) => editar(bloque.clave, id, texto)"
        @eliminar="(id) => eliminar(bloque.clave, id)"
      />
    </div>
  </div>
</template>
