<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { obtenerNodosUnifilar, obtenerResumenNodo } from '@/core/services/telemetry'
import { cursoOnboardingEconomico } from '@/features/aprendizaje/content/cursoOnboardingEconomico'
import type { EnlacePantalla } from '@/features/aprendizaje/schemas/cursoOnboarding'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const route = useRoute()
const dispositivos = useDispositivosStore()

const plantaIdRuta = computed(() => {
  const valor = route.params.plantaId
  return typeof valor === 'string' ? valor : ''
})

// Slug o UUID de la ruta resuelto al UUID real, para las llamadas a la API.
const plantaIdApi = computed(
  () => dispositivos.plantaPorSlugOId(plantaIdRuta.value)?.id ?? plantaIdRuta.value,
)

// `undefined` mientras se resuelve; `null` si la planta no tiene acometida con potencia contratada.
const nodoAcometidaId = ref<string | null | undefined>(undefined)

// Dashboard-nodo muestra demanda y contratada solo con un nodo seleccionado (modo Σ Total no las
// tiene). Busca la acometida de la planta y confirma que tenga contratada, con la misma regla que
// `tieneDemandaMensual` del dashboard: si no, el módulo no promete una tarjeta que no aparece (D6).
async function resolverAcometida(plantaId: string): Promise<string | null> {
  try {
    const unifilar = await obtenerNodosUnifilar(plantaId)
    const acometida = unifilar.nodos.find((n) => n.tipo === 'acometida')
    if (!acometida) return null
    const resumen = await obtenerResumenNodo(plantaId, acometida.id)
    const conContratada =
      resumen.potencia_contratada_punta_kw != null ||
      resumen.potencia_contratada_fuera_punta_kw != null ||
      resumen.potencia_adquirida_punta_en_curso_kw != null ||
      resumen.potencia_adquirida_fuera_punta_en_curso_kw != null
    return conContratada ? acometida.id : null
  } catch {
    return null
  }
}

watch(
  plantaIdApi,
  async (plantaId) => {
    nodoAcometidaId.value = undefined
    if (!plantaId) return
    if (dispositivos.plantas.length === 0) void dispositivos.cargarPlantas()
    const id = await resolverAcometida(plantaId)
    // Descarta la respuesta si el usuario cambió de planta mientras tanto.
    if (plantaId === plantaIdApi.value) nodoAcometidaId.value = id
  },
  { immediate: true },
)

interface EnlaceResuelto {
  clave: string
  etiqueta: string
  to: { name: string; params: Record<string, string> } | null
  aviso: string | null
}

// Un enlace a `dashboard-nodo` se resuelve con la acometida; sin ella, cae al dashboard con el
// aviso de la planta. Mientras se resuelve, no muestra el enlace al nodo.
function resolverEnlace(enlace: EnlacePantalla, indice: number): EnlaceResuelto {
  const clave = `${enlace.ruta}-${indice}`
  if (enlace.ruta !== 'dashboard-nodo') {
    return {
      clave,
      etiqueta: enlace.etiqueta,
      to: { name: enlace.ruta, params: { plantaId: plantaIdRuta.value } },
      aviso: null,
    }
  }
  if (nodoAcometidaId.value === undefined) {
    return { clave, etiqueta: enlace.etiqueta, to: null, aviso: null }
  }
  if (nodoAcometidaId.value) {
    return {
      clave,
      etiqueta: enlace.etiqueta,
      to: {
        name: 'dashboard-nodo',
        params: { plantaId: plantaIdRuta.value, nodoId: nodoAcometidaId.value },
      },
      aviso: null,
    }
  }
  return {
    clave,
    etiqueta: 'Ver el dashboard de la planta',
    to: { name: 'planta', params: { plantaId: plantaIdRuta.value } },
    aviso: enlace.sinDatos ?? null,
  }
}

function enlacesDe(enlaces: EnlacePantalla[]): EnlaceResuelto[] {
  return enlaces.map(resolverEnlace)
}

// URL del curso público de venta (www-datamaq). Opcional: si falta o no es https, no se muestra.
const urlCursoPublico = import.meta.env.VITE_URL_CURSO_PUBLICO
const cursoPublicoVisible =
  typeof urlCursoPublico === 'string' && urlCursoPublico.startsWith('https://')
</script>

<template>
  <div class="aprendizaje-page flex-1 overflow-y-auto">
    <div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-4 sm:px-6">
      <header class="flex flex-col gap-2">
        <h1 class="text-xl font-semibold">{{ cursoOnboardingEconomico.titulo }}</h1>
        <p class="text-sm">{{ cursoOnboardingEconomico.introduccion }}</p>
        <a
          v-if="cursoPublicoVisible"
          data-test="enlace-curso-publico"
          :href="urlCursoPublico"
          target="_blank"
          rel="noopener"
          class="text-sm underline"
          >Curso público: entendé tu factura de energía</a
        >
      </header>

      <article
        v-for="modulo in cursoOnboardingEconomico.modulos"
        :key="modulo.id"
        :data-test="`modulo-${modulo.id}`"
        class="flex flex-col gap-3 rounded-lg border p-4"
      >
        <h2 class="text-lg font-semibold">{{ modulo.id }}. {{ modulo.titulo }}</h2>
        <p>{{ modulo.concepto }}</p>
        <p class="text-sm italic">{{ modulo.analogia }}</p>

        <p class="text-sm">
          <span class="font-semibold">En tu factura:</span> {{ modulo.renglonFactura }}
        </p>

        <div v-if="modulo.ejemplo" class="rounded bg-black/5 p-3 text-sm">
          <span class="font-semibold">{{ modulo.ejemplo.rotulo }}:</span> {{ modulo.ejemplo.texto }}
        </div>

        <p class="text-sm"><span class="font-semibold">Qué hacer:</span> {{ modulo.tarea }}</p>

        <div v-if="modulo.dondeLoVes.length > 0" class="flex flex-col gap-1 text-sm">
          <span class="font-semibold">Dónde lo ves en la app:</span>
          <template v-for="enlace in enlacesDe(modulo.dondeLoVes)" :key="enlace.clave">
            <RouterLink
              v-if="enlace.to"
              :to="enlace.to"
              class="underline"
              :data-test="`enlace-${modulo.id}`"
              >{{ enlace.etiqueta }}</RouterLink
            >
            <p v-if="enlace.aviso" data-test="aviso-sin-contratada" class="italic">
              {{ enlace.aviso }}
            </p>
          </template>
        </div>

        <p v-if="modulo.notaSinPantalla" data-test="nota-sin-pantalla" class="text-sm italic">
          {{ modulo.notaSinPantalla }}
        </p>
      </article>
    </div>
  </div>
</template>
