<script setup lang="ts">
import { computed, toRef } from 'vue'

import { useProduccionMaquina } from '@/features/maquinas/composables/useProduccionMaquina'
import {
  baseAtrasada,
  formatearMomento,
  formatearUnidades,
} from '@/features/maquinas/dominio/produccion'

const props = defineProps<{ maquinaId: string }>()
const { resumen, fallo } = useProduccionMaquina(toRef(props, 'maquinaId'))

const visible = computed(
  () => fallo.value || (resumen.value !== null && resumen.value.estado !== 'SIN_EQUIPO'),
)

const cifras = computed(() => {
  const r = resumen.value
  if (!r) return []
  return [
    { id: 'produccion-hoy', titulo: 'Hoy', valor: r.hoy?.unidades },
    { id: 'produccion-total', titulo: 'Contador del equipo', valor: r.total?.unidades },
  ].map((c) => ({ ...c, texto: formatearUnidades(c.valor, r.unidad) }))
})

const momento = (iso: string) => formatearMomento(iso, resumen.value?.zona_horaria ?? null)
const base = computed(() => baseAtrasada(resumen.value?.hoy ?? null))
</script>

<template>
  <div v-if="visible" data-test="produccion-maquina" class="mt-4 border-t border-dm-text-0/10 pt-4">
    <h3 class="mb-2 text-xs font-bold text-dm-text-0">Producción</h3>

    <p v-if="fallo" role="alert" data-test="produccion-error" class="text-xs text-dm-error">
      No se pudo cargar la producción.
    </p>

    <template v-else-if="resumen">
      <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div v-for="cifra in cifras" :key="cifra.id">
          <dt class="text-xs text-dm-text-muted">{{ cifra.titulo }}</dt>
          <dd :data-test="cifra.id" class="text-2xl font-extrabold text-dm-text-0">
            {{ cifra.texto }}
          </dd>
        </div>
      </dl>

      <p v-if="resumen.ultima_lectura_en" class="mt-2 text-[11px] text-dm-text-muted">
        Última lectura: {{ momento(resumen.ultima_lectura_en) }}
      </p>
      <p v-if="base" data-test="produccion-aviso-base" class="mt-1 text-[11px] text-dm-warning">
        «Hoy» incluye lo contado desde la lectura del {{ momento(base) }}.
      </p>
      <p
        v-if="resumen.hora_confiable === false"
        data-test="produccion-aviso-hora"
        class="mt-1 text-[11px] text-dm-warning"
      >
        La hora de las lecturas puede estar corrida.
      </p>
    </template>
  </div>
</template>
