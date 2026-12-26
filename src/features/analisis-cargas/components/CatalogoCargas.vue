<script setup lang="ts">
import { ETIQUETA_ORIGEN_FIRMA, type Carga } from '@/core/types/cargas'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

withDefaults(
  defineProps<{
    cargas: Carga[]
    cargando: boolean
    puedeEscribir?: boolean
  }>(),
  {
    puedeEscribir: true,
  },
)

const emit = defineEmits<{
  inicializarPresets: []
  abrirModalCrear: []
  toggleActiva: [cargaId: string, activa: boolean]
}>()
</script>

<template>
  <div class="catalogo-cargas space-y-4">
    <!-- Barra superior de acciones -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold text-dm-text-0">Aparatos Registrados</h3>
        <p class="text-xs text-dm-text-muted">
          Catálogo del medidor usado para desagregación heurística y balance de energía.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <BaseButton
          data-test="btn-nueva-carga"
          variante="secundario"
          :deshabilitado="cargando || !puedeEscribir"
          class="py-2 text-xs"
          @click="emit('abrirModalCrear')"
        >
          + Nueva Carga
        </BaseButton>

        <BaseButton
          v-if="cargas.length > 0"
          data-test="btn-inicializar-presets"
          variante="primario"
          :deshabilitado="cargando || !puedeEscribir"
          class="py-2 text-xs"
          @click="emit('inicializarPresets')"
        >
          Cargar electrodomésticos típicos
        </BaseButton>
      </div>
    </div>

    <!-- Estado vacío -->
    <div
      v-if="cargas.length === 0"
      class="rounded-xl border border-dashed border-dm-border-0 p-8 text-center"
    >
      <div class="mx-auto max-w-md space-y-3">
        <div
          class="inline-flex h-12 w-12 items-center justify-center rounded-full bg-dm-accent/10 text-dm-accent"
        >
          <BaseIcono nombre="rayo" class="text-xl" />
        </div>
        <h4 class="text-base font-medium text-dm-text-0">Sin cargas configuradas</h4>
        <p class="text-xs text-dm-text-muted">
          Para que el motor de desagregación reconozca los consumos individuales, inicializá el
          catálogo con los 9 electrodomésticos estándar precalibrados de fábrica (heladera, pava,
          termotanque, etc.).
        </p>
        <div class="pt-2">
          <BaseButton
            data-test="btn-inicializar-presets"
            variante="primario"
            :deshabilitado="cargando || !puedeEscribir"
            @click="emit('inicializarPresets')"
          >
            Cargar electrodomésticos típicos
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- Lista de cargas del medidor -->
    <div
      v-else
      tabindex="0"
      role="region"
      aria-label="Catálogo de cargas"
      class="overflow-x-auto rounded-xl border border-dm-border-0 bg-dm-surface-0/60"
    >
      <table
        class="w-full text-left text-xs text-dm-text-0"
        aria-label="Tabla de cargas y electrodomésticos"
      >
        <thead
          class="border-b border-dm-border-0 bg-dm-surface-1/50 font-medium text-dm-text-muted"
        >
          <tr>
            <th scope="col" class="px-4 py-3">Nombre</th>
            <th scope="col" class="px-4 py-3">Categoría</th>
            <th scope="col" class="px-4 py-3">Naturaleza</th>
            <th scope="col" class="px-4 py-3 text-right">Potencia Nominal</th>
            <th scope="col" class="px-4 py-3 text-center">Firma / Calibración</th>
            <th scope="col" class="px-4 py-3 text-center">Estado</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-dm-border-0/40 font-mono">
          <tr
            v-for="carga in cargas"
            :key="carga.id"
            class="transition-colors hover:bg-dm-surface-1/30"
          >
            <td class="px-4 py-3 font-sans font-medium text-dm-text-0">
              {{ carga.nombre }}
            </td>
            <td class="px-4 py-3 font-sans text-dm-text-muted">
              {{ carga.categoria }}
            </td>
            <td class="px-4 py-3 font-sans text-dm-text-muted">
              {{ carga.naturaleza_electrica }}
            </td>
            <td class="px-4 py-3 text-right font-medium text-dm-text-0">
              {{
                carga.potencia_nominal_w !== null
                  ? `${carga.potencia_nominal_w} W`
                  : carga.potencia_esperada_w !== null
                    ? `${carga.potencia_esperada_w} W`
                    : '-'
              }}
            </td>
            <td class="px-4 py-3 text-center font-sans">
              <BaseBadge
                :etiqueta="
                  carga.firma
                    ? ETIQUETA_ORIGEN_FIRMA[carga.firma.origen]
                    : carga.esta_caracterizada
                      ? 'Precalibrada'
                      : 'Sin firma'
                "
                :variante="carga.firma || carga.esta_caracterizada ? 'exito' : 'neutro'"
              />
            </td>
            <td class="px-4 py-3 text-center font-sans">
              <button
                type="button"
                :disabled="!puedeEscribir"
                class="rounded px-2 py-1 text-xs font-medium cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                :class="
                  carga.activa
                    ? 'bg-dm-success/15 text-dm-success hover:bg-dm-success/25'
                    : 'bg-dm-text-0/10 text-dm-text-muted hover:bg-dm-text-0/20'
                "
                @click="emit('toggleActiva', carga.id, !carga.activa)"
              >
                {{ carga.activa ? 'Activa' : 'Inactiva' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
