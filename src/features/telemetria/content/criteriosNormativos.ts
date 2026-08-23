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
    norma: 'Regulación ENRE (Res. 184/2000)',
    limiteBadge: 'Límite \u2265 0.95',
    colorClase: 'primary',
    descripcion:
      'Según la reglamentación de suministro eléctrico (Resolución ENRE 184/2000 y actualizaciones), las instalaciones comerciales e industriales deben mantener un factor de potencia medio igual o superior a 0.95. Valores inferiores generan recargos tarifarios automáticos por exceso de energía reactiva inductiva en la facturación de las distribuidoras (Edenor, Edesur, EPE, EPEC).',
  },
  {
    id: 'tension-suministro',
    numero: 2,
    titulo: 'Tensión de Suministro',
    norma: 'Banda Contractual ENRE',
    limiteBadge: '220 V \u00B1 10%',
    colorClase: 'success',
    descripcion:
      'La tensión de fase nominal es de 220 V (380 V trifásica). La tolerancia contractual admisible según el marco regulatorio es de \u00B110%:',
    puntosDetalle: [
      {
        etiqueta: 'Banda Normal (Verde)',
        descripcion: '198.0 V a 242.0 V (Operación reglamentaria dentro de contrato).',
      },
      {
        etiqueta: 'Advertencia (Amarillo)',
        descripcion:
          '190.0 V \u2013 198.0 V (Subtensión) o 242.0 V \u2013 248.0 V (Sobretensión moderada).',
      },
      {
        etiqueta: 'Crítico (Rojo)',
        descripcion:
          '< 190.0 V o > 248.0 V (Riesgo inminente de daño en equipamiento electrónico y motores).',
      },
    ],
  },
  {
    id: 'desbalance-fases',
    numero: 3,
    titulo: 'Desbalance de Fases (VUR)',
    norma: 'NEMA MG-1 / IEC 61000',
    limiteBadge: 'Máx. 2.0%',
    colorClase: 'warning',
    descripcion:
      'La tasa de desbalance de tensiones (Voltage Unbalance Rate) no debe superar el 2.0%. Un desbalance del 2% en tensiones induce entre un 12% y un 20% de asimetría en corrientes en motores de inducción por componentes de secuencia negativa, elevando drásticamente la temperatura interna de los devanados y reduciendo a la mitad la vida útil del aislamiento (Ley de Arrhenius). Desbalances superiores al 3.0% exigen desclasificación obligatoria de potencia.',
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
