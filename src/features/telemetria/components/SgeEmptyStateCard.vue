<script setup lang="ts">
defineProps<{
  mensaje?: string
}>()

function contactarSoporte() {
  window.open(
    'mailto:contacto@datamaq.com.ar?subject=Solicitud%20de%20Asesoramiento%20SGEn%20ISO%2050001&body=Hola%20equipo%20DataMaq,%20deseamos%20iniciar%20la%20caracterizaci%C3%B3n%20energ%C3%A9tica%20e%20implementaci%C3%B3n%20del%20SGEn%20ISO%2050001%20en%20nuestra%20planta.',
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
          <span>⚠️</span>
          <span>Telemetría Estándar · SGEn no configurado</span>
        </span>
        <h3 class="mt-2 text-base font-bold text-dm-text-0">
          Esta instalación no cuenta con un SGEn ISO 50001 activo
        </h3>
      </div>

      <button
        data-test="btn-solicitar-sgen"
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-lg bg-dm-primary px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-dm-primary-hover active:scale-95 shadow-sm cursor-pointer touch-manipulation whitespace-nowrap"
        @click="contactarSoporte"
      >
        <span>🌱</span>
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
      class="rounded-lg border border-dm-border bg-dm-bg/60 p-3 text-xs text-dm-text-2 space-y-1.5"
    >
      <p class="font-semibold text-dm-text-0">
        💡 ¿Qué beneficios aporta certificar o implementar la ISO 50001 con DataMaq?
      </p>
      <ul class="list-disc pl-4 space-y-1">
        <li>Identificación y control sistemático de Usos Significativos de la Energía (USEs).</li>
        <li>
          Eliminación sistemática de penalizaciones por factor de potencia inductivo y capacitivo.
        </li>
        <li>
          Protocolos de arranque escalonado para reducir el cargo por potencia máxima contratada.
        </li>
      </ul>
    </div>
  </div>
</template>
