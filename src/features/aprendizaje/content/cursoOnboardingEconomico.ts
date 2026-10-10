import {
  CursoOnboardingSchema,
  type CursoOnboarding,
} from '@/features/aprendizaje/schemas/cursoOnboarding'

// Contrato común con el curso de venta de www-datamaq (spec `cursos-economicos-clientes.md`,
// "Guion maestro"). Ningún módulo agrega conceptos, fórmulas ni normas fuera de esa tabla.
// Ejemplos numéricos: solo ilustrativos, con números redondos (D4). Sin datos de clientes reales.
const CONTENIDO: CursoOnboarding = {
  titulo: 'Entendé lo que se paga: curso de onboarding económico',
  introduccion:
    'Seis conceptos para leer tu factura y tomar decisiones. Cada módulo te muestra dónde lo ves en la app.',
  modulos: [
    {
      id: 'C1',
      titulo: 'Energía (kWh) y potencia (kW)',
      concepto:
        'La potencia (kW) es la rapidez con la que se consume energía en cada instante. La energía (kWh) es esa potencia sumada en el tiempo. Tu factura cobra las dos cosas.',
      analogia: 'Es como el velocímetro (kW) frente al odómetro (kWh) de un auto.',
      renglonFactura: 'Cargo variable por kWh y cargo por kW.',
      ejemplo: {
        rotulo: 'Ejemplo ilustrativo',
        texto: 'Una planta que consume 100 kW durante 10 horas gasta 1.000 kWh.',
      },
      dondeLoVes: [{ etiqueta: 'Ver la potencia en el dashboard', ruta: 'planta' }],
      notaSinPantalla: null,
      tarea:
        'Mirá la potencia en el dashboard en un día de producción normal y anotá el pico y el promedio.',
    },
    {
      id: 'C2',
      titulo: 'Demanda de 15 minutos y potencia contratada',
      concepto:
        'La demanda máxima es la potencia media integrada en 15 minutos más alta del período, no un pico instantáneo: un arranque de motor no la define. La potencia contratada es el límite que acordaste con la distribuidora. Si la demanda supera la contratada, se paga el exceso.',
      analogia: 'Es como el peaje: pagás el carril que reservaste y te cobran extra si te pasás.',
      renglonFactura: 'Potencia contratada y potencia adquirida (punta y fuera de punta).',
      ejemplo: {
        rotulo: 'Ejemplo ilustrativo',
        texto:
          'Con 500 kW contratados y 540 kW adquiridos, el exceso es de 40 kW. Con una tarifa de 10 por kW, el exceso cuesta 400 más el cargo de la potencia contratada.',
      },
      dondeLoVes: [
        {
          etiqueta: 'Ver la demanda de 15 min y la contratada en el dashboard',
          ruta: 'dashboard-nodo',
          nodo: 'acometida',
          sinDatos:
            'Tu planta todavía no tiene potencia contratada cargada en el sistema, así que la tarjeta de demanda no aparece. Pedila a DataMaq para verla.',
        },
        { etiqueta: 'Ver el costo estimado del período', ruta: 'facturas' },
      ],
      notaSinPantalla: null,
      tarea:
        'Compará la potencia adquirida del último período con la contratada. Si la contratada siempre sobra, anotá cuánto podrías bajarla.',
    },
    {
      id: 'C3',
      titulo: 'Franjas horarias: punta, resto y valle',
      concepto:
        'La franja de punta del modelo de DataMaq va de 18:00 a 23:00. La potencia (kW) se cobra en dos franjas: punta y fuera de punta. La energía (kWh) se cobra en tres: punta, resto y valle. El valle es la franja más barata; sus horas las define la distribuidora y figuran en tu factura.',
      analogia: 'La misma ruta cuesta más en hora pico, y menos de madrugada.',
      renglonFactura: 'Potencia en punta y fuera de punta; energía en punta, resto y valle.',
      ejemplo: null,
      dondeLoVes: [
        {
          etiqueta: 'Ver la demanda por franja en el dashboard',
          ruta: 'dashboard-nodo',
          nodo: 'acometida',
          sinDatos:
            'Tu planta todavía no tiene potencia contratada cargada en el sistema, así que la demanda por franja no aparece en el dashboard. Pedila a DataMaq para verla.',
        },
      ],
      notaSinPantalla: null,
      tarea:
        'Identificá qué procesos corren en punta. Si alguno puede pasarse a la franja de valle sin afectar la producción, anotalo.',
    },
    {
      id: 'C4',
      titulo: 'Consumo de base',
      concepto:
        'Es la energía que consume la planta cuando no produce: noches y fines de semana. No aparece como renglón propio: está dentro de los kWh.',
      analogia: 'Es como una canilla que gotea: no la usás y igual pagás.',
      renglonFactura: 'No es un renglón: está dentro de los kWh.',
      ejemplo: null,
      dondeLoVes: [{ etiqueta: 'Ver el consumo fuera de horario en el dashboard', ruta: 'planta' }],
      notaSinPantalla: null,
      tarea:
        'Mirá la potencia de una madrugada o un domingo. Si queda prendido algo sin producir, anotá qué es y apagalo.',
    },
    {
      id: 'C5',
      titulo: 'Energía reactiva y factor de potencia (cos φ)',
      concepto:
        'La energía reactiva (kVArh) sostiene los campos magnéticos de motores y transformadores, sin hacer trabajo útil. El factor de potencia cos φ mide qué parte de la potencia aparente (kVA) es trabajo útil (kW). En Edenor y Edesur, la Res. ENRE 85/2024 fija el límite inductivo en 0,95. Si tu distribuidora es EDELAP, el recargo lo define el cuadro tarifario del OCEBA: consultalo ahí.',
      analogia: 'Es la espuma de la cerveza: ocupa lugar en el vaso pero no se toma.',
      renglonFactura: 'Recargo por bajo factor de potencia, cuando corresponde.',
      ejemplo: {
        rotulo: 'Ejemplo ilustrativo',
        texto:
          'Con 80 kW de potencia activa y 100 kVA de potencia aparente, cos φ es 0,80: bajo el límite de 0,95.',
      },
      dondeLoVes: [],
      notaSinPantalla:
        'Todavía no hay pantalla de penalización por reactiva en la app. Este concepto se aprende acá; el dato lo consultás en tu factura.',
      tarea:
        'Revisá en tu factura si aparece recargo por factor de potencia. Si aparece, preguntá a tu técnico por una evaluación de bancos de capacitores.',
    },
    {
      id: 'C6',
      titulo: 'Consumo específico (EnPI) y línea base (EnB)',
      concepto:
        'El EnPI es la energía consumida por unidad producida (kWh por unidad). La línea base (EnB) es la referencia histórica contra la que se compara el EnPI. Sirve para distinguir un ahorro real de "produje menos".',
      analogia: 'Es como medir litros cada 100 km, no litros totales.',
      renglonFactura: 'No está en la factura: se construye con tus datos de producción.',
      ejemplo: {
        rotulo: 'Ejemplo ilustrativo',
        texto:
          'Si una línea gastaba 2 kWh por unidad y ahora gasta 1,6 kWh por unidad, el EnPI bajó 20 %.',
      },
      dondeLoVes: [{ etiqueta: 'Ver el consumo específico por máquina', ruta: 'maquinas-planta' }],
      notaSinPantalla:
        'La línea base todavía no se calcula en la app. Hoy solo se ve el consumo específico por máquina; la referencia histórica la definís con tu equipo.',
      tarea:
        'Elegí una máquina, anotá su consumo específico de este mes y el del mes anterior. Compará con lo que produjo.',
    },
  ],
}

export const cursoOnboardingEconomico: CursoOnboarding = CursoOnboardingSchema.parse(CONTENIDO)
