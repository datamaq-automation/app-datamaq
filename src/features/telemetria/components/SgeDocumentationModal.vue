<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { getActivePinia } from 'pinia'
import { SGE_DEFAULT_CATALOGO } from '@/core/constants/sgeDefaultCatalogo'
import {
  evaluarEstadoSgen,
  obtenerGuiasPorRol,
  type EstadoCompetenciasUsuario,
  type SgeDocArticle,
} from '@/core/types/sgeDocs'
import SgeEmptyStateCard from '@/features/telemetria/components/SgeEmptyStateCard.vue'
import SgeRoleGuideCard from '@/features/telemetria/components/SgeRoleGuideCard.vue'
import {
  obtenerDocumentacionSge,
  obtenerMisCompetencias,
  registrarAcuseCapacitacion,
} from '@/features/telemetria/services/sgeService'

const props = defineProps<{
  abierto: boolean
  rol?: string | null
}>()

const emit = defineEmits<{
  (e: 'cerrar'): void
}>()

function obtenerRolSesion(): string | null {
  const pinia = getActivePinia()
  if (!pinia) return null
  const authState = (
    pinia.state.value as Record<string, { sesion?: { rol?: string | null } } | undefined>
  )?.auth
  return authState?.sesion?.rol ?? null
}

const rolUsuario = computed(() => props.rol || obtenerRolSesion() || 'operador')

const tabActiva = ref<'mi_rol' | 'diagnostico' | 'normativa' | 'procedimientos'>('mi_rol')
const articulos = ref<SgeDocArticle[]>(SGE_DEFAULT_CATALOGO)
const competencias = ref<EstadoCompetenciasUsuario | null>(null)
const firmandoId = ref<string | null>(null)
const errorAcuse = ref<string | null>(null)

async function cargarDatos() {
  const rolPrevisualizacion = props.rol?.trim() ? props.rol.trim() : undefined
  const [docs, comp] = await Promise.all([
    obtenerDocumentacionSge(rolPrevisualizacion),
    obtenerMisCompetencias(),
  ])
  articulos.value = docs
  competencias.value = comp
}

async function onFirmarAcuse(articuloId: string) {
  firmandoId.value = articuloId
  errorAcuse.value = null
  try {
    const res = await registrarAcuseCapacitacion(articuloId)
    if (res) {
      const actualizadas = await obtenerMisCompetencias()
      if (actualizadas) competencias.value = actualizadas
      else errorAcuse.value = 'El acuse quedó firmado, pero no se pudo actualizar el avance.'
    } else {
      const titulo = articulos.value.find((a) => a.id === articuloId)?.titulo ?? 'la guía'
      errorAcuse.value = `No se pudo confirmar la firma del acuse de «${titulo}». Probá de nuevo.`
    }
  } finally {
    firmandoId.value = null
  }
}

const idsCompletados = computed(() => {
  return new Set(competencias.value?.capacitacionesCompletadas.map((c) => c.articuloId) ?? [])
})

const porcentajeCumplimiento = computed(() => {
  return competencias.value?.porcentajeCumplimiento ?? 0
})

watch(
  () => props.abierto,
  (nuevoAbierto) => {
    if (nuevoAbierto) {
      errorAcuse.value = null
      cargarDatos()
    }
  },
  { immediate: true },
)

const estadoSgen = computed(() => evaluarEstadoSgen(articulos.value))
const guiasRolActual = computed(() =>
  obtenerGuiasPorRol(rolUsuario.value, estadoSgen.value.articulos),
)

const guiasDiagnostico = computed(() =>
  articulos.value.filter(
    (a) =>
      a.categoria === 'metas_enpi' ||
      a.id.startsWith('sge-diag') ||
      a.id.startsWith('sge-ome') ||
      a.referenciaIso.toLowerCase().includes('50002'),
  ),
)

const guiasNormativas = computed(() =>
  articulos.value.filter((a) => a.categoria === 'normativa_enre' || a.categoria === 'politica'),
)

const guiasProcedimientos = computed(() =>
  articulos.value.filter((a) => a.categoria === 'operacion' || a.categoria === 'mantenimiento'),
)

function manejarKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.abierto) {
    emit('cerrar')
  }
}

onMounted(() => {
  window.addEventListener('keydown', manejarKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', manejarKeyDown)
})
</script>

<template>
  <div
    v-if="abierto"
    data-test="modal-sge-contenedor"
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
  >
    <!-- Backdrop -->
    <div
      data-test="modal-sge-backdrop"
      class="fixed inset-0 bg-black/60 backdrop-blur-xs"
      @click="emit('cerrar')"
    />

    <!-- Modal Card -->
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-sge-titulo"
      class="relative z-10 flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border border-dm-border bg-dm-bg p-6 shadow-2xl transition-all"
    >
      <!-- Cabecera -->
      <div class="flex items-center justify-between border-b border-dm-border pb-4">
        <div>
          <h2
            id="modal-sge-titulo"
            class="text-xl font-bold text-dm-text-0 flex items-center gap-2"
          >
            <span>📖 Documentación SGE ISO 50001</span>
            <span
              data-test="sge-rol-badge"
              class="rounded bg-dm-primary/20 px-2 py-0.5 text-xs font-medium text-dm-primary"
            >
              Rol: {{ rolUsuario }}
            </span>
          </h2>
          <p class="text-xs text-dm-text-2 mt-0.5">Sistema de Gestión de la Energía (ISO 50001)</p>
        </div>
        <button
          data-test="btn-cerrar-sge-docs"
          class="rounded-lg p-2 text-dm-text-2 hover:bg-dm-surface hover:text-dm-text-0"
          aria-label="Cerrar modal"
          @click="emit('cerrar')"
        >
          ✕
        </button>
      </div>

      <!-- Barra de Progreso de Competencias (ISO 50001 §7.2 / §7.3) -->
      <div
        v-if="competencias"
        data-test="sge-progreso-competencias"
        class="mt-3 rounded-lg border border-dm-border bg-dm-surface-1 p-3"
      >
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold text-dm-text-0"
            >Avance de Capacitación (ISO 50001 §7.2 / §7.3):</span
          >
          <span class="font-bold text-dm-primary">{{ porcentajeCumplimiento }}%</span>
        </div>
        <div class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-dm-border">
          <div
            class="h-full bg-dm-primary transition-all duration-300"
            :style="{ width: `${porcentajeCumplimiento}%` }"
          />
        </div>
      </div>

      <p
        v-if="errorAcuse"
        role="alert"
        data-test="error-acuse"
        class="mt-3 rounded-lg bg-dm-danger/10 p-2 text-sm text-dm-danger"
      >
        {{ errorAcuse }}
      </p>

      <!-- Navegación por Pestañas -->
      <div class="flex border-b border-dm-border mt-4 gap-2 text-sm font-medium text-dm-text-2">
        <button
          data-test="tab-sge-mi-rol"
          class="px-4 py-2 border-b-2 transition-colors"
          :class="
            tabActiva === 'mi_rol'
              ? 'border-dm-primary text-dm-primary font-bold'
              : 'border-transparent hover:text-dm-text-0'
          "
          @click="tabActiva = 'mi_rol'"
        >
          📋 Mi Rol en la ISO 50001
        </button>
        <button
          data-test="tab-sge-diagnostico"
          class="px-4 py-2 border-b-2 transition-colors"
          :class="
            tabActiva === 'diagnostico'
              ? 'border-dm-primary text-dm-primary font-bold'
              : 'border-transparent hover:text-dm-text-0'
          "
          @click="tabActiva = 'diagnostico'"
        >
          📊 Diagnóstico & OMEs (PAC)
        </button>
        <button
          data-test="tab-sge-normativa"
          class="px-4 py-2 border-b-2 transition-colors"
          :class="
            tabActiva === 'normativa'
              ? 'border-dm-primary text-dm-primary font-bold'
              : 'border-transparent hover:text-dm-text-0'
          "
          @click="tabActiva = 'normativa'"
        >
          ⚖️ Criterios Normativos & ENRE
        </button>
        <button
          data-test="tab-sge-procedimientos"
          class="px-4 py-2 border-b-2 transition-colors"
          :class="
            tabActiva === 'procedimientos'
              ? 'border-dm-primary text-dm-primary font-bold'
              : 'border-transparent hover:text-dm-text-0'
          "
          @click="tabActiva = 'procedimientos'"
        >
          🛠️ Procedimientos Operativos
        </button>
      </div>

      <!-- Contenido Escroleable -->
      <div class="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
        <!-- Tab 1: Mi Rol -->
        <div v-if="tabActiva === 'mi_rol'" class="space-y-4">
          <SgeEmptyStateCard
            v-if="!estadoSgen.tieneSgenActivo"
            :mensaje="estadoSgen.mensajeEstado"
          />
          <p class="text-xs text-dm-text-2">
            <span v-if="estadoSgen.tieneSgenActivo">
              Guías y obligaciones asignadas específicamente para el perfil
              <strong class="text-dm-primary">{{ rolUsuario }}</strong> en el SGE:
            </span>
            <span v-else>
              Pautas transversales de eficiencia recomendadas para el perfil
              <strong class="text-dm-primary">{{ rolUsuario }}</strong
              >:
            </span>
          </p>
          <SgeRoleGuideCard
            v-for="articulo in guiasRolActual"
            :key="articulo.id"
            :articulo="articulo"
            :completada="idsCompletados.has(articulo.id)"
            :firmando="firmandoId === articulo.id"
            @firmar-acuse="onFirmarAcuse"
          />
        </div>

        <!-- Tab: Diagnóstico Energético & OMEs (Preludio SGEn) -->
        <div v-else-if="tabActiva === 'diagnostico'" class="space-y-4">
          <p class="text-xs text-dm-text-2">
            Diagnóstico Energético Preliminar (ISO 50002 / PAC), línea de base de consumo y
            Oportunidades de Mejora (OMEs):
          </p>
          <SgeRoleGuideCard
            v-for="articulo in guiasDiagnostico"
            :key="articulo.id"
            :articulo="articulo"
            :completada="idsCompletados.has(articulo.id)"
            :firmando="firmandoId === articulo.id"
            @firmar-acuse="onFirmarAcuse"
          />
        </div>

        <!-- Tab: Criterios Normativos -->
        <div v-else-if="tabActiva === 'normativa'" class="space-y-4">
          <p class="text-xs text-dm-text-2">
            Parámetros de calidad electrotécnica normativos (ENRE / IEC / IRAM):
          </p>
          <SgeRoleGuideCard
            v-for="articulo in guiasNormativas"
            :key="articulo.id"
            :articulo="articulo"
            :completada="idsCompletados.has(articulo.id)"
            :firmando="firmandoId === articulo.id"
            @firmar-acuse="onFirmarAcuse"
          />
        </div>

        <!-- Tab 3: Procedimientos -->
        <div v-else-if="tabActiva === 'procedimientos'" class="space-y-4">
          <p class="text-xs text-dm-text-2">
            Instructivos operativos de piso de planta, maniobras y mantenimiento:
          </p>
          <SgeRoleGuideCard
            v-for="articulo in guiasProcedimientos"
            :key="articulo.id"
            :articulo="articulo"
            :completada="idsCompletados.has(articulo.id)"
            :firmando="firmandoId === articulo.id"
            @firmar-acuse="onFirmarAcuse"
          />
        </div>
      </div>

      <!-- Pie de Modal -->
      <div
        class="border-t border-dm-border pt-3 flex items-center justify-between text-xs text-dm-text-2"
      >
        <span>🌱 Norma ISO 50001:2018 · Gestión de la Energía</span>
        <button
          class="rounded bg-dm-surface px-3 py-1.5 font-medium text-dm-text-0 hover:bg-dm-border"
          @click="emit('cerrar')"
        >
          Entendido
        </button>
      </div>
    </div>
  </div>
</template>
