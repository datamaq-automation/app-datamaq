<script setup lang="ts">
import type { DiagnosticoAsistencia, Hallazgo } from '@/core/types/asistencia'
import { describirNivel } from '@/features/asistencia/dominio/asistencia'
import { formatearMomento } from '@/shared/utils/format'

defineProps<{ diagnostico: DiagnosticoAsistencia }>()

/** El equipo se nombra aparte solo si el texto del hallazgo no lo nombra ya. */
function equipoAparte(hallazgo: Hallazgo): string | null {
  const nombre = hallazgo.dispositivo_nombre
  return nombre && !hallazgo.texto.includes(nombre) ? nombre : null
}
</script>

<template>
  <div class="text-sm text-dm-text-0">
    <ul v-if="diagnostico.hallazgos.length > 0" class="mb-3 divide-y divide-dm-text-0/10">
      <li
        v-for="(hallazgo, i) in diagnostico.hallazgos"
        :key="`${hallazgo.codigo}-${hallazgo.dispositivo_id}-${i}`"
        data-test="hallazgo"
        class="py-2"
      >
        <strong :class="describirNivel(hallazgo.nivel).clase">{{
          describirNivel(hallazgo.nivel).etiqueta
        }}</strong>
        {{ hallazgo.texto }}
        <span v-if="equipoAparte(hallazgo) || hallazgo.medido_en" class="block text-dm-text-muted">
          {{
            [
              equipoAparte(hallazgo),
              hallazgo.medido_en && `Hora del dato: ${formatearMomento(hallazgo.medido_en)}`,
            ]
              .filter(Boolean)
              .join(' · ')
          }}
        </span>
      </li>
    </ul>
    <p>{{ diagnostico.sugerencia }}</p>
    <p v-if="diagnostico.hallazgos.length > 0" class="mt-1 text-dm-text-muted">
      Revisado: {{ formatearMomento(diagnostico.evaluado_en) }}
    </p>
  </div>
</template>
