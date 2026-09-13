import {
  TENSION_NOMINAL_MONOFASICA_V,
  TENSION_NOMINAL_TRIFASICA_V,
  UMBRAL_CRITICO_ALTO,
  UMBRAL_CRITICO_BAJO,
  UMBRAL_DESBALANCE_VUR_CRIT,
  UMBRAL_DESBALANCE_VUR_WARN,
  UMBRAL_ENRE_MAX,
  UMBRAL_ENRE_MIN,
  UMBRAL_FP_OPTIMO,
} from '@/features/telemetria/dominio/umbrales'

export interface ConductorNormativo {
  fase: string
  colorNombre: string
  badgeClase: string
  textoColorClase: string
  bordeClase: string
}

export interface PuntoDetalleNormativo {
  etiqueta: string
  descripcion: string
}

export interface CriterioNormativo {
  id: string
  numero: number
  titulo: string
  norma: string
  limiteBadge: string
  colorClase: 'primary' | 'success' | 'warning' | 'info' | 'neutral'
  descripcion: string
  puntosDetalle?: PuntoDetalleNormativo[]
  conductores?: ConductorNormativo[]
}

export const CRITERIOS_NORMATIVOS: readonly CriterioNormativo[] = [
  {
    id: 'factor-potencia',
    numero: 1,
    titulo: 'Factor de Potencia (FP / cos \u03C6)',
    norma: 'Res. ENRE 184/2000 y Programa de Mejora del FP (Res. 85/2024)',
    limiteBadge: `Límite \u2265 ${UMBRAL_FP_OPTIMO}`,
    colorClase: 'primary',
    descripcion: `La Resolución ENRE 184/2000 estableció el recargo tarifario por bajo factor de potencia (límite original 0.85). El Programa para la Mejora del Factor de Potencia (Resolución ENRE 85/2024) elevó ese límite a ${UMBRAL_FP_OPTIMO}. En ambos casos, el recargo alcanza a instalaciones comerciales e industriales con medición de energía reactiva — quedan exentas las categorías residenciales monofásicas (T1-R). Valores inferiores generan recargos tarifarios automáticos por exceso de energía reactiva inductiva en la facturación de las distribuidoras (Edenor, Edesur, EPE, EPEC).`,
  },
  {
    id: 'tension-suministro',
    numero: 2,
    titulo: 'Tensión de Suministro',
    norma: 'Banda Contractual ENRE',
    limiteBadge: `${TENSION_NOMINAL_MONOFASICA_V} V \u00B1 10%`,
    colorClase: 'success',
    descripcion: `La tensión de fase nominal es de ${TENSION_NOMINAL_MONOFASICA_V} V (${TENSION_NOMINAL_TRIFASICA_V} V trifásica). La tolerancia contractual admisible según el marco regulatorio es de \u00B110%:`,
    puntosDetalle: [
      {
        etiqueta: 'Banda Normal (Verde)',
        descripcion: `${UMBRAL_ENRE_MIN.toFixed(1)} V a ${UMBRAL_ENRE_MAX.toFixed(1)} V (Operación reglamentaria dentro de contrato).`,
      },
      {
        etiqueta: 'Advertencia (Amarillo)',
        descripcion: `${UMBRAL_CRITICO_BAJO.toFixed(1)} V \u2013 ${UMBRAL_ENRE_MIN.toFixed(1)} V (Subtensión) o ${UMBRAL_ENRE_MAX.toFixed(1)} V \u2013 ${UMBRAL_CRITICO_ALTO.toFixed(1)} V (Sobretensión moderada).`,
      },
      {
        etiqueta: 'Crítico (Rojo)',
        descripcion: `< ${UMBRAL_CRITICO_BAJO.toFixed(1)} V o > ${UMBRAL_CRITICO_ALTO.toFixed(1)} V (Riesgo inminente de daño en equipamiento electrónico y motores).`,
      },
    ],
  },
  {
    id: 'desbalance-fases',
    numero: 3,
    titulo: 'Desbalance de Fases (VUR)',
    norma: 'NEMA MG-1 / IEC 61000',
    limiteBadge: `Máx. ${UMBRAL_DESBALANCE_VUR_WARN.toFixed(1)}%`,
    colorClase: 'warning',
    descripcion: `La tasa de desbalance de tensiones (Voltage Unbalance Rate) no debe superar el ${UMBRAL_DESBALANCE_VUR_WARN.toFixed(1)}%. Un desbalance del 2% en tensiones induce entre un 12% y un 20% de asimetría en corrientes en motores de inducción por componentes de secuencia negativa, elevando drásticamente la temperatura interna de los devanados y reduciendo a la mitad la vida útil del aislamiento (Ley de Arrhenius). Desbalances superiores al ${UMBRAL_DESBALANCE_VUR_CRIT.toFixed(1)}% exigen desclasificación obligatoria de potencia.`,
  },
  {
    id: 'codigo-conductores',
    numero: 4,
    titulo: 'Código de Conductores',
    norma: 'Norma IRAM 2183 / 2001',
    limiteBadge: 'Norma IRAM',
    colorClase: 'neutral',
    descripcion:
      'Identificación cromática normalizada de fases y conductores activos según reglamentación electrotécnica argentina:',
    conductores: [
      {
        fase: 'R',
        colorNombre: 'Fase R (Marrón)',
        badgeClase: 'bg-dm-fase-r text-white',
        textoColorClase: 'text-dm-text-0',
        bordeClase: 'border-dm-fase-r/40 bg-dm-fase-r/10',
      },
      {
        fase: 'S',
        colorNombre: 'Fase S (Negro)',
        badgeClase: 'bg-neutral-800 text-white border border-neutral-600',
        textoColorClase: 'text-neutral-200',
        bordeClase: 'border-neutral-600 bg-neutral-900/60',
      },
      {
        fase: 'T',
        colorNombre: 'Fase T (Rojo)',
        badgeClase: 'bg-red-600 text-white',
        textoColorClase: 'text-red-400',
        bordeClase: 'border-red-500/40 bg-red-500/10',
      },
      {
        fase: 'N',
        colorNombre: 'Neutro (Celeste)',
        badgeClase: 'bg-sky-500 text-white',
        textoColorClase: 'text-sky-400',
        bordeClase: 'border-sky-500/40 bg-sky-500/10',
      },
    ],
  },
  {
    id: 'distorsion-armonica',
    numero: 5,
    titulo: 'Distorsión Armónica Total (THD / Harmonics)',
    norma: 'Norma IEEE 519-2022 / IEC 61000-2-4',
    limiteBadge: 'THD(V) \u2264 5.0%',
    colorClase: 'warning',
    descripcion:
      'La proliferación de cargas no lineales (variadores de frecuencia VFD, fuentes conmutadas, rectificadores e iluminación LED) inyecta corrientes armónicas que distorsionan la onda de tensión en toda la planta.',
    puntosDetalle: [
      {
        etiqueta: 'Límite de Tensión (IEEE 519)',
        descripcion:
          'La distorsión armónica total de tensión THD(V) no debe superar el 5.0% en el punto de suministro (ningún armónico individual > 3.0%).',
      },
      {
        etiqueta: 'Riesgo en Capacitores (Resonancia)',
        descripcion:
          'A frecuencias armónicas (250 Hz / 350 Hz), los bancos de condensadores convencionales pueden entrar en resonancia paralelo con el transformador, multiplicando las corrientes armónicas hasta su destrucción térmica o explosión.',
      },
      {
        etiqueta: 'Sobrecarga en Neutro (Armónicos Triplens)',
        descripcion:
          'Los armónicos múltiplos de tres (3°, 9°, 15°) no se cancelan en el neutro sino que se suman algebraicamente (In = 3 × I3), pudiendo alcanzar 130%–170% de la corriente de fase.',
      },
      {
        etiqueta: 'Pérdidas en Motores y Transformadores',
        descripcion:
          'Aumento exponencial de pérdidas por corrientes de Foucault (proporcionales a f²) y pulsaciones de par por armónicos de secuencia negativa (5°, 11°).',
      },
    ],
  },
]
