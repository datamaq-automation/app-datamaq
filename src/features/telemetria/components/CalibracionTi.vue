<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'

import type { CambioCalibracion, Dispositivo } from '@/core/types/dispositivo'
import {
  etiquetaInversion,
  etiquetaOrden,
  MINIMO_MOTIVO,
  ORDENES_FASES,
} from '@/features/telemetria/dominio/calibracionMedidor'
import BaseButton from '@/shared/ui/BaseButton.vue'

/** Inversión y orden de fases: cambian lo que se mide, así que llevan motivo y confirmación (#328). */
const props = defineProps<{
  dispositivo: Dispositivo
  guardando?: boolean
  /** Por qué no se guardó. Lo cargado queda en pantalla. */
  error?: string | null
  /** Se guardó recién. */
  guardada?: boolean
}>()
const emit = defineEmits<{ guardar: [cambio: CambioCalibracion]; editar: [] }>()

const invertidoActual = computed(() => props.dispositivo.invertido ?? false)
const ordenActual = computed(() => props.dispositivo.orden_fases?.join('-') || null)

const invertido = ref(false)
const orden = ref<string | null>(null)
const motivo = ref('')
const confirmando = ref(false)
const errorValidacion = ref<string | null>(null)
const tituloConfirmar = ref<HTMLElement | null>(null)

// Al abrir y después de guardar, el formulario parte de lo que tiene el medidor.
watch(
  [() => props.dispositivo.id, invertidoActual, ordenActual],
  () => {
    invertido.value = invertidoActual.value
    orden.value = ordenActual.value
    motivo.value = ''
    confirmando.value = false
    errorValidacion.value = null
  },
  { immediate: true },
)

/** Un orden que hoy no se acepta (p. ej. `R-S`) se muestra igual, para no aparentar que está vacío. */
const ordenFueraDeLista = computed(() =>
  ordenActual.value && !(ORDENES_FASES as readonly string[]).includes(ordenActual.value)
    ? ordenActual.value
    : null,
)

const cambios = computed(() => [
  ...(invertido.value !== invertidoActual.value
    ? [
        {
          campo: 'Inversión de TI',
          antes: etiquetaInversion(invertidoActual.value),
          despues: etiquetaInversion(invertido.value),
        },
      ]
    : []),
  ...(orden.value !== ordenActual.value
    ? [
        {
          campo: 'Orden de fases',
          antes: etiquetaOrden(ordenActual.value),
          despues: etiquetaOrden(orden.value),
        },
      ]
    : []),
])

async function revisar(): Promise<void> {
  emit('editar')
  errorValidacion.value = null
  if (cambios.value.length === 0) {
    errorValidacion.value = 'No cambiaste la inversión ni el orden de fases.'
  } else if (motivo.value.trim().length < MINIMO_MOTIVO) {
    errorValidacion.value = `Escribí el motivo del cambio (al menos ${MINIMO_MOTIVO} caracteres).`
  } else {
    confirmando.value = true
    await nextTick()
    tituloConfirmar.value?.focus()
  }
}

function volver(): void {
  confirmando.value = false
  emit('editar')
}

function confirmar(): void {
  if (props.guardando) return
  // Solo lo que cambió: un campo ausente no se escribe.
  emit('guardar', {
    motivo: motivo.value.trim(),
    ...(invertido.value !== invertidoActual.value ? { invertido: invertido.value } : {}),
    ...(orden.value !== ordenActual.value ? { orden_fases: orden.value } : {}),
  })
}

const CLASE_CAMPO =
  'w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50'
const CLASE_ETIQUETA = 'mb-1 block text-xs font-semibold text-dm-text-muted'
</script>

<template>
  <section
    aria-labelledby="calibracion-ti-titulo"
    data-test="calibracion-ti"
    class="space-y-3 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 text-xs sm:text-sm"
  >
    <h3 id="calibracion-ti-titulo" class="text-sm font-bold text-dm-text-0">
      Calibración de los TI
    </h3>
    <p class="text-xs text-dm-text-muted">
      Cambia cómo se calculan las mediciones desde ahora. Se guarda aparte y queda registrado.
    </p>

    <form v-if="!confirmando" class="space-y-3" @submit.prevent="revisar">
      <label for="checkbox-invertido" class="flex items-center gap-2 text-dm-text-0">
        <input id="checkbox-invertido" v-model="invertido" type="checkbox" />
        Invertir TI (180°)
      </label>
      <div>
        <label for="select-orden-fases" :class="CLASE_ETIQUETA">Orden de fases</label>
        <select
          id="select-orden-fases"
          v-model="orden"
          data-test="select-orden-fases"
          :class="CLASE_CAMPO"
        >
          <option :value="null">{{ etiquetaOrden(null) }}</option>
          <option v-if="ordenFueraDeLista" :value="ordenFueraDeLista">
            {{ ordenFueraDeLista }}
          </option>
          <option v-for="opcion in ORDENES_FASES" :key="opcion" :value="opcion">
            {{ opcion }}
          </option>
        </select>
      </div>
      <div>
        <label for="motivo-calibracion" :class="CLASE_ETIQUETA">Motivo del cambio</label>
        <textarea
          id="motivo-calibracion"
          v-model="motivo"
          rows="2"
          data-test="motivo-calibracion"
          :class="CLASE_CAMPO"
        />
      </div>
      <p v-if="errorValidacion" role="alert" class="text-dm-danger">{{ errorValidacion }}</p>
      <p v-if="guardada" role="status" data-test="calibracion-guardada" class="text-dm-success">
        Calibración guardada.
      </p>
      <div class="flex justify-end">
        <BaseButton tipo="submit" variante="secundario" data-test="btn-revisar-calibracion">
          Revisar cambio
        </BaseButton>
      </div>
    </form>

    <div v-else data-test="confirmar-calibracion" class="space-y-3">
      <h4 ref="tituloConfirmar" tabindex="-1" class="font-semibold text-dm-text-0 outline-none">
        ¿Guardar este cambio en «{{ dispositivo.nombre }}»?
      </h4>
      <dl class="space-y-2 text-dm-text-0">
        <div v-for="cambio in cambios" :key="cambio.campo">
          <dt class="text-xs text-dm-text-muted">{{ cambio.campo }}</dt>
          <dd>
            Antes: {{ cambio.antes }}. Ahora: <strong>{{ cambio.despues }}</strong
            >.
          </dd>
        </div>
        <div>
          <dt class="text-xs text-dm-text-muted">Motivo</dt>
          <dd class="break-words">{{ motivo.trim() }}</dd>
        </div>
      </dl>
      <p v-if="error" role="alert" data-test="error-calibracion" class="text-dm-danger">
        {{ error }}
      </p>
      <div class="flex flex-wrap justify-end gap-3">
        <BaseButton
          tipo="button"
          variante="secundario"
          data-test="btn-volver-calibracion"
          :deshabilitado="guardando"
          @click="volver"
        >
          Volver a editar
        </BaseButton>
        <BaseButton
          tipo="button"
          variante="primario"
          data-test="btn-confirmar-calibracion"
          :deshabilitado="guardando"
          @click="confirmar"
        >
          {{ guardando ? 'Guardando...' : 'Confirmar y guardar' }}
        </BaseButton>
      </div>
    </div>
  </section>
</template>
