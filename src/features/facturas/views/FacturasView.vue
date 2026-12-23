<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'

import CostoEstimadoFacturaCard from '@/features/facturas/components/CostoEstimadoFacturaCard.vue'
import DetalleFacturaPeriodo from '@/features/facturas/components/DetalleFacturaPeriodo.vue'
import FormularioCargaFactura from '@/features/facturas/components/FormularioCargaFactura.vue'
import FormularioSubidaFactura from '@/features/facturas/components/FormularioSubidaFactura.vue'
import GraficoEnergiaFactura from '@/features/facturas/components/GraficoEnergiaFactura.vue'
import GraficoPotenciaFactura from '@/features/facturas/components/GraficoPotenciaFactura.vue'
import RecomendadorCscCard from '@/features/facturas/components/RecomendadorCscCard.vue'
import TablaHistoricoFacturas from '@/features/facturas/components/TablaHistoricoFacturas.vue'
import { useFacturaSeleccionadaUrl } from '@/features/facturas/composables/useFacturaSeleccionadaUrl'
import { vecinosPeriodo } from '@/features/facturas/dominio/navegacionFactura'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'
import BaseCard from '@/shared/ui/BaseCard.vue'
import SeccionPlegable from '@/shared/ui/SeccionPlegable.vue'

const props = defineProps<{
  plantaId: string
}>()

const facturas = useFacturasStore()
const { seleccionado, presenteEnUrl, seleccionar, mover, cerrar } = useFacturaSeleccionadaUrl()

const FRANJAS = [
  { id: 'punta', nombre: 'Punta' },
  { id: 'fueraPunta', nombre: 'Fuera de punta' },
] as const
const franja = ref<(typeof FRANJAS)[number]['id']>('punta')

/** El backend todavía no recibe archivos: el formulario queda oculto salvo que se lo habilite. */
const subirFacturaHabilitado = import.meta.env.VITE_FEATURE_SUBIR_FACTURA === 'true'

const facturaSeleccionada = computed(
  () => facturas.facturasOrdenadas.find((f) => f.periodo === seleccionado.value) ?? null,
)
const vecinos = computed(() =>
  seleccionado.value
    ? vecinosPeriodo(
        facturas.facturasOrdenadas.map((f) => f.periodo),
        seleccionado.value,
      )
    : { anterior: null, siguiente: null },
)

// `?factura=` que no corresponde a ninguna factura de esta planta (mal formada o de un mes sin
// factura): se limpia, pero solo con el histórico de esta planta ya cargado.
watchEffect(() => {
  const historicoListo = !facturas.cargando && facturas.plantaId === props.plantaId
  if (presenteEnUrl.value && historicoListo && facturaSeleccionada.value === null) cerrar()
})
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:px-6">
    <h1 class="text-xl font-bold text-dm-text-0 sm:text-2xl">Facturas</h1>
    <BaseCard titulo="Costo estimado del período">
      <CostoEstimadoFacturaCard :planta-id="plantaId" />
    </BaseCard>
    <p v-if="facturas.error" data-test="facturas-error" class="text-sm text-dm-danger">
      {{ facturas.error }}
    </p>
    <DetalleFacturaPeriodo
      v-if="facturaSeleccionada"
      :factura="facturaSeleccionada"
      :anterior="vecinos.anterior"
      :siguiente="vecinos.siguiente"
      @mover="mover"
      @cerrar="cerrar"
    />
    <BaseCard titulo="Potencia">
      <div role="group" aria-label="Franja horaria" class="mb-2 flex gap-1 text-sm">
        <button
          v-for="opcion in FRANJAS"
          :key="opcion.id"
          type="button"
          :data-test="`btn-franja-${opcion.id}`"
          :aria-pressed="franja === opcion.id"
          class="min-h-[48px] cursor-pointer touch-manipulation rounded-lg px-3 font-semibold transition-colors"
          :class="
            franja === opcion.id
              ? 'bg-dm-primary/20 text-dm-primary'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="franja = opcion.id"
        >
          {{ opcion.nombre }}
        </button>
      </div>
      <GraficoPotenciaFactura
        :facturas="facturas.facturasOrdenadas"
        :franja="franja"
        :seleccionado="seleccionado"
        @seleccionar="seleccionar"
      />
    </BaseCard>
    <BaseCard titulo="Energía">
      <GraficoEnergiaFactura
        :facturas="facturas.facturasOrdenadas"
        :seleccionado="seleccionado"
        @seleccionar="seleccionar"
      />
    </BaseCard>
    <BaseCard titulo="Histórico de facturas">
      <TablaHistoricoFacturas
        :facturas="facturas.facturasOrdenadas"
        :seleccionado="seleccionado"
        @seleccionar="seleccionar"
      />
    </BaseCard>
    <RecomendadorCscCard />
    <SeccionPlegable
      titulo="Cargar una factura a mano"
      clave="factura-manual"
      :abierto-por-defecto="false"
    >
      <BaseCard titulo="Carga manual de factura con balance contable">
        <FormularioCargaFactura />
      </BaseCard>
    </SeccionPlegable>
    <BaseCard v-if="subirFacturaHabilitado" titulo="Subir factura en PDF">
      <FormularioSubidaFactura />
    </BaseCard>
  </div>
</template>
