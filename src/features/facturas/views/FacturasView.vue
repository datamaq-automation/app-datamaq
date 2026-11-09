<script setup lang="ts">
import { computed, watchEffect } from 'vue'

import CostoEstimadoFacturaCard from '@/features/facturas/components/CostoEstimadoFacturaCard.vue'
import DetalleFacturaPeriodo from '@/features/facturas/components/DetalleFacturaPeriodo.vue'
import FormularioCargaFactura from '@/features/facturas/components/FormularioCargaFactura.vue'
import FormularioSubidaFactura from '@/features/facturas/components/FormularioSubidaFactura.vue'
import GraficoEnergiaFactura from '@/features/facturas/components/GraficoEnergiaFactura.vue'
import GraficoPotenciaFactura from '@/features/facturas/components/GraficoPotenciaFactura.vue'
import RecomendadorCscCard from '@/features/facturas/components/RecomendadorCscCard.vue'
import TarjetaCostoEnergia from '@/features/facturas/components/TarjetaCostoEnergia.vue'
import TablaHistoricoFacturas from '@/features/facturas/components/TablaHistoricoFacturas.vue'
import { useFacturaSeleccionadaUrl } from '@/features/facturas/composables/useFacturaSeleccionadaUrl'
import { vecinosPeriodo } from '@/features/facturas/dominio/navegacionFactura'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'
import BaseCard from '@/shared/ui/BaseCard.vue'

const props = defineProps<{
  plantaId: string
}>()

const facturas = useFacturasStore()
const { seleccionado, presenteEnUrl, seleccionar, mover, cerrar } = useFacturaSeleccionadaUrl()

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
    <BaseCard titulo="Subir factura">
      <FormularioSubidaFactura />
    </BaseCard>
    <BaseCard titulo="Carga manual de factura con balance contable">
      <FormularioCargaFactura />
    </BaseCard>
    <BaseCard titulo="Optimización de Capacidad Convenida (CSC)">
      <RecomendadorCscCard />
    </BaseCard>
    <BaseCard titulo="Costo estimado del período">
      <CostoEstimadoFacturaCard :planta-id="plantaId" />
    </BaseCard>
    <BaseCard titulo="Costo de energía">
      <TarjetaCostoEnergia :planta-id="plantaId" />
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
    <BaseCard titulo="Potencia — Punta">
      <GraficoPotenciaFactura
        :facturas="facturas.facturasOrdenadas"
        franja="punta"
        :seleccionado="seleccionado"
        @seleccionar="seleccionar"
      />
    </BaseCard>
    <BaseCard titulo="Potencia — Fuera de Punta">
      <GraficoPotenciaFactura
        :facturas="facturas.facturasOrdenadas"
        franja="fueraPunta"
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
  </div>
</template>
