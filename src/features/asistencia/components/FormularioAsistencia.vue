<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'

import { ApiError } from '@/core/http/client'
import { crearCaso, diagnosticar } from '@/core/services/asistencia'
import { listarDispositivos } from '@/core/services/telemetry'
import type { DiagnosticoAsistencia, MotivoAsistencia } from '@/core/types/asistencia'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { Planta } from '@/core/types/planta'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import ResultadoDiagnostico from '@/features/asistencia/components/ResultadoDiagnostico.vue'
import {
  LARGO_MAXIMO_DESCRIPCION,
  MOTIVOS,
  textoEspera,
} from '@/features/asistencia/dominio/asistencia'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = defineProps<{
  plantas: Planta[]
  plantaInicial: string | null
  dispositivoInicial: string | null
  motivoInicial: MotivoAsistencia | null
}>()

const emit = defineEmits<{
  creado: [id: string]
  /** El servidor ya tenía un pedido de este formulario: hay que mostrarlo en la lista. */
  yaRegistrado: []
}>()

const equipos = ref<Dispositivo[]>([])
const errorEquipos = ref(false)
onMounted(async () => {
  try {
    equipos.value = await listarDispositivos()
  } catch {
    errorEquipos.value = true
  }
})

// Lo que elige la persona; mientras no elija, vale el contexto con el que llegó.
const plantaElegida = ref<string | null>(null)
const equipoElegido = ref<string | null>(null)
const motivo = ref<MotivoAsistencia | null>(props.motivoInicial)

const plantaId = computed(() => {
  if (plantaElegida.value !== null) return plantaElegida.value
  const delEquipo = equipos.value.find((e) => e.id === props.dispositivoInicial)?.planta_id
  const unica = props.plantas.length === 1 ? props.plantas[0]?.id : null
  return delEquipo ?? props.plantaInicial ?? unica ?? ''
})
const equiposDePlanta = computed(() => equipos.value.filter((e) => e.planta_id === plantaId.value))
const equipoId = computed(() => {
  const id = equipoElegido.value ?? props.dispositivoInicial
  return equiposDePlanta.value.some((e) => e.id === id) ? (id ?? '') : ''
})
const motivoElegido = computed(() => MOTIVOS.find((m) => m.id === motivo.value) ?? null)

const diagnostico = ref<DiagnosticoAsistencia | null>(null)
const errorDiagnostico = ref<string | null>(null)
/** Ya se revisó, o no se pudo: en los dos casos se puede pedir asistencia. */
const revisado = ref(false)
const ocupado = ref<'revisando' | 'enviando' | null>(null)
const tituloResultado = ref<HTMLElement | null>(null)

function descartarResultado(): void {
  revisado.value = false
  diagnostico.value = null
  errorDiagnostico.value = null
  errorEnvio.value = null
}
function elegirPlanta(evento: Event): void {
  plantaElegida.value = (evento.target as HTMLSelectElement).value
  equipoElegido.value = ''
  descartarResultado()
}
function elegirEquipo(evento: Event): void {
  equipoElegido.value = (evento.target as HTMLSelectElement).value
  descartarResultado()
}

function pedido() {
  return {
    planta_id: plantaId.value,
    motivo: motivo.value!,
    ...(equipoId.value && { dispositivo_id: equipoId.value }),
  }
}
const mensajeDe = (e: unknown) =>
  e instanceof Error ? e.message : 'No se pudo completar la operación.'

async function revisar(): Promise<void> {
  if (!plantaId.value || !motivo.value || ocupado.value) return
  descartarResultado()
  ocupado.value = 'revisando'
  try {
    diagnostico.value = await diagnosticar(pedido())
  } catch (e) {
    errorDiagnostico.value = mensajeDe(e)
  } finally {
    revisado.value = true
    ocupado.value = null
  }
  await nextTick()
  tituloResultado.value?.focus()
}

const descripcion = ref('')
const errorEnvio = ref<string | null>(null)
// Se conserva al reintentar, aunque cambie el texto: si el primer envío llegó y se perdió la
// respuesta, el servidor devuelve ese caso (o avisa con 409) en vez de crear otro.
let claveEnvio = crypto.randomUUID()

async function enviar(): Promise<void> {
  const texto = descripcion.value.trim()
  if (!texto || !motivo.value || ocupado.value) return
  ocupado.value = 'enviando'
  errorEnvio.value = null
  try {
    const caso = await crearCaso({ ...pedido(), descripcion: texto, clave_envio: claveEnvio })
    emit('creado', caso.id)
  } catch (e) {
    const status = e instanceof ApiError ? e.status : undefined
    if (status === 409) {
      claveEnvio = crypto.randomUUID()
      errorEnvio.value =
        'Tu pedido anterior ya había quedado registrado: está en la lista de casos. Si este es otro, volvé a enviarlo.'
      emit('yaRegistrado')
    } else if (status === 429) {
      errorEnvio.value = `Llegaste al máximo de pedidos por hora. ${textoEspera((e as ApiError).retryAfterSegundos)}`
    } else {
      errorEnvio.value = `${mensajeDe(e)} Lo que escribiste sigue acá.`
    }
  } finally {
    ocupado.value = null
  }
}

const CLASE_CAMPO =
  'min-h-[48px] w-full rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 text-base text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50'
</script>

<template>
  <div>
    <form data-test="form-diagnostico" @submit.prevent="revisar">
      <fieldset :disabled="ocupado !== null" class="flex flex-col gap-4">
        <div v-if="plantas.length !== 1">
          <label for="asistencia-planta" class="mb-1 block text-sm text-dm-text-muted"
            >Planta</label
          >
          <select
            id="asistencia-planta"
            :value="plantaId"
            required
            :class="CLASE_CAMPO"
            @change="elegirPlanta"
          >
            <option value="" disabled>Elegí una planta</option>
            <option v-for="planta in plantas" :key="planta.id" :value="planta.id">
              {{ planta.nombre }}
            </option>
          </select>
        </div>

        <fieldset>
          <legend class="mb-1 text-sm text-dm-text-muted">¿Qué te pasa?</legend>
          <label
            v-for="opcion in MOTIVOS"
            :key="opcion.id"
            class="flex min-h-[48px] cursor-pointer items-center gap-3 text-base text-dm-text-0"
          >
            <input
              v-model="motivo"
              type="radio"
              name="motivo"
              required
              :value="opcion.id"
              class="h-5 w-5 shrink-0 accent-dm-primary"
              @change="descartarResultado"
            />
            {{ opcion.opcion }}
          </label>
        </fieldset>

        <div>
          <label for="asistencia-equipo" class="mb-1 block text-sm text-dm-text-muted"
            >Equipo</label
          >
          <select
            id="asistencia-equipo"
            :value="equipoId"
            :class="CLASE_CAMPO"
            @change="elegirEquipo"
          >
            <option value="">Toda la planta</option>
            <option v-for="equipo in equiposDePlanta" :key="equipo.id" :value="equipo.id">
              {{ equipo.nombre }}{{ equipo.esta_activo ? '' : ' (equipo inactivo)' }}
            </option>
          </select>
          <p v-if="errorEquipos" role="alert" class="mt-1 text-sm text-dm-danger">
            No pudimos cargar los equipos. Podés seguir con toda la planta.
          </p>
        </div>

        <BaseButton
          tipo="submit"
          data-test="btn-revisar"
          :variante="revisado ? 'secundario' : 'primario'"
        >
          {{
            ocupado === 'revisando'
              ? 'Revisando…'
              : motivoElegido?.revisa === false
                ? 'Continuar'
                : 'Revisar'
          }}
        </BaseButton>
      </fieldset>
    </form>

    <section v-if="revisado" data-test="resultado" class="mt-6">
      <h2
        ref="tituloResultado"
        tabindex="-1"
        class="mb-2 text-base font-semibold text-dm-text-0 outline-none"
      >
        {{ errorDiagnostico ? 'No pudimos revisar' : 'Qué encontramos' }}
      </h2>
      <ResultadoDiagnostico v-if="diagnostico" :diagnostico="diagnostico" />
      <p v-else role="alert" class="text-sm text-dm-danger">
        {{ errorDiagnostico }} Igual podés pedir asistencia.
      </p>

      <form class="mt-6" data-test="form-caso" @submit.prevent="enviar">
        <fieldset :disabled="ocupado !== null">
          <label for="asistencia-descripcion" class="mb-1 block text-sm text-dm-text-0">
            ¿No alcanza? Contanos qué pasa
          </label>
          <textarea
            id="asistencia-descripcion"
            v-model="descripcion"
            required
            rows="4"
            :maxlength="LARGO_MAXIMO_DESCRIPCION"
            aria-describedby="asistencia-largo"
            :class="CLASE_CAMPO"
          />
          <p id="asistencia-largo" class="mb-3 text-xs text-dm-text-muted">
            {{ descripcion.length }} de {{ LARGO_MAXIMO_DESCRIPCION }} caracteres
          </p>
          <BaseButton tipo="submit" data-test="btn-pedir-asistencia">
            {{ ocupado === 'enviando' ? 'Enviando…' : 'Pedir asistencia' }}
          </BaseButton>
        </fieldset>
        <p
          v-if="errorEnvio"
          role="alert"
          data-test="error-envio"
          class="mt-3 text-sm text-dm-danger"
        >
          {{ errorEnvio }}
        </p>
      </form>
      <EnlaceWhatsapp v-if="errorDiagnostico || errorEnvio" />
    </section>
  </div>
</template>
