<script setup lang="ts">
import { MARCA } from '@/shared/config/marca'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

defineProps<{
  mensaje?: string
}>()

function contactarSoporte() {
  const cuerpo = encodeURIComponent(
    `Hola equipo ${MARCA.nombreCorto}, deseamos iniciar la caracterización energética e implementación del SGEn ISO 50001 en nuestra planta.`,
  )
  window.open(
    `mailto:${MARCA.emailContacto}?subject=Solicitud%20de%20Asesoramiento%20SGEn%20ISO%2050001&body=${cuerpo}`,
    '_blank',
  )
}
</script>

<template>
  <div
    data-test="sge-empty-state"
    class="rounded-xl border border-dm-warning/40 bg-dm-surface p-5 shadow-sm space-y-4"
  >
    <div
      class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dm-border pb-3"
    >
      <div>
        <span
          class="inline-flex items-center gap-1.5 rounded-md bg-dm-warning/15 px-2.5 py-1 text-xs font-semibold text-dm-warning"
        >
          <BaseIcono nombre="alerta" />
          <span>Telemetría Estándar · SGEn no configurado</span>
        </span>
        <h3 class="mt-2 text-base font-bold text-dm-text-0">
          Esta instalación no cuenta con un SGEn ISO 50001 activo
        </h3>
      </div>

      <button
        data-test="btn-solicitar-sgen"
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-lg bg-dm-primary px-3.5 py-2 text-xs font-semibold text-dm-on-primary transition-all hover:bg-dm-primary-hover active:scale-95 shadow-sm cursor-pointer touch-manipulation whitespace-nowrap"
        @click="contactarSoporte"
      >
        <span>Solicitar asesoramiento SGEn</span>
      </button>
    </div>

    <p class="text-xs sm:text-sm text-dm-text-1 leading-relaxed">
      {{
        mensaje ||
        'Actualmente la planta opera bajo telemetría eléctrica continua. Para acceder a instructivos específicos por máquina, líneas de base energética (LBE) e indicadores de desempeño (EnPI), se requiere la caracterización energética de la instalación.'
      }}
    </p>

    <div
      class="rounded-lg border border-dm-border bg-dm-bg/60 p-3 text-xs text-dm-text-2 space-y-2"
    >
      <p class="font-semibold text-dm-text-0">
        ¿Cómo iniciar la transición hacia la ISO 50001 con {{ MARCA.nombreCorto }}?
      </p>
      <div class="space-y-1.5 text-dm-text-1">
        <p>
          <strong class="text-dm-primary"
            >1. Diagnóstico Energético Preliminar (ISO 50002 / PAC):</strong
          >
          Relevamiento del piso de consumo de base en vacío (~70 kW) e inventario de Usos
          Significativos de la Energía (USEs).
        </p>
        <p>
          <strong class="text-dm-primary">2. Plan de Oportunidades de Mejora (OMEs):</strong>
          Alivio de picos de potencia en punta, preenfriado y compensación de reactiva.
        </p>
        <p>
          <strong class="text-dm-primary"
            >3. Certificación y Seguimiento Continuo (ISO 50001):</strong
          >
          Establecimiento de Líneas de Base Energética (LBE) y control automatizado de EnPIs desde
          la telemetría.
        </p>
      </div>
    </div>
  </div>
</template>
