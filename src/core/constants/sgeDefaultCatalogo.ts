import type { SgeDocArticle } from '@/core/types/sgeDocs'
import { MARCA } from '@/shared/config/marca'

/**
 * Catálogo genérico de guías SGE (Sistema de Gestión de la Energía, ISO 50001) usado como
 * fallback cuando `GET /api/v1/sge/documentacion` falla o no responde — ver `sgeService.ts`.
 * No debe contener nombres de organizaciones ni ejemplos de una industria específica, ya que
 * puede mostrarse a cualquier cuenta mientras el backend no entregue su propio catálogo.
 */
export const SGE_DEFAULT_CATALOGO: SgeDocArticle[] = [
  {
    id: 'sge-pol-01',
    titulo: 'Política Energética Institucional (ISO 50001:2018)',
    categoria: 'politica',
    rolesPermitidos: ['operador', 'mantenimiento', 'ingeniero', 'admin'],
    resumen:
      'Compromiso de la organización para la reducción continua del consumo específico de energía y la mitigación de sobrecostos tarifarios ENRE.',
    puntosClave: [
      'Uso eficiente de la energía como variable estratégica en el proceso productivo.',
      'Cumplimiento normativo estricto del factor de potencia (cos phi >= 0.95).',
      'Priorización de compras y mantenimiento con criterio de eficiencia energética.',
    ],
    accionesInmediatas: [
      'Reportar inmediatamente fugas de aire comprimido en líneas de producción.',
      'Mantener apagada la iluminación y equipos auxiliares durante paradas operativas.',
    ],
    referenciaIso: 'Cláusula 5.2 - Política Energética',
  },
  {
    id: 'sge-op-01',
    titulo: 'Procedimiento Operativo: Paradas Operativas y Horario Pico',
    categoria: 'operacion',
    rolesPermitidos: ['operador', 'mantenimiento'],
    resumen:
      'Instrucciones de apagado secuencial para evitar demanda máxima en horas de punta tarifaria (18:00 a 23:00).',
    puntosClave: [
      'Escalonamiento de arranque de grandes motores (compresores > 30 kW y secadores).',
      'Monitoreo de potencia activa instantánea en el TGBT antes de iniciar procesos de alta demanda.',
      'Procedimiento de parada limpia de líneas de producción secundarias.',
    ],
    accionesInmediatas: [
      'No encender dos compresores principales en simultáneo durante el horario pico.',
      'Verificar que el indicador de potencia del Dashboard permanezca en zona verde (< 80% potencia contratada).',
    ],
    referenciaIso: 'Cláusula 8.1 - Planificación y Control Operativo',
  },
  {
    id: 'sge-mtto-01',
    titulo: 'Protocolo de Mantenimiento Electrotécnico y Bancos de Capacitores',
    categoria: 'mantenimiento',
    rolesPermitidos: ['mantenimiento', 'ingeniero'],
    resumen:
      'Rutina de compensación de reactiva y mantenimiento de tableros TGBT. La hace solo personal electricista habilitado.',
    puntosClave: [
      'Verificación mensual de fusibles y contactores de capacitores de paso, a cargo de personal electricista habilitado.',
      'Medición de temperatura por termografía en conexiones principales del TGBT, a cargo de personal electricista habilitado.',
      'Supervisión del desbalance de tensión (VUR <= 2.0%) en fases R, S, T.',
    ],
    accionesInmediatas: [
      'Si el cos phi cae por debajo de 0.95 en el Dashboard, pedir la inspección de los capacitores a personal electricista habilitado.',
      'Si sube la temperatura del transformador, pedir la revisión del filtro de armónicos a personal electricista habilitado.',
    ],
    referenciaIso: 'Cláusula 8.1 - Mantenimiento de Usos Significativos de la Energía (USE)',
  },
  {
    id: 'sge-ing-01',
    titulo: 'Criterios de Calidad de Energía y Análisis de Armónicos (THD)',
    categoria: 'normativa_enre',
    rolesPermitidos: ['ingeniero', 'admin'],
    resumen:
      'Límites normativos ENRE / IEC para distorsión armónica y desbalance en instalaciones industriales.',
    puntosClave: [
      'Tensión contractual de suministro: 198 V - 242 V (220 V +/- 10%). Disparo crítico en < 190 V y > 248 V.',
      'Desbalance VUR crítico mayor al 3.0% causa sobrecalentamiento prematuro de motores trifásicos.',
      'Código de colores de fases según Norma IRAM 2183 (R: Marrón, S: Negro, T: Rojo, N: Celeste).',
    ],
    accionesInmediatas: [
      'Generar reporte de calidad si THD_V supera el 5.0%.',
      'Ajustar dimensionamiento Qc cuando el factor de potencia caiga fuera de banda.',
    ],
    referenciaIso: 'Cláusula 6.6 - Indicadores de Desempeño Energético (EnPIs) y LBE',
  },
  {
    id: 'sge-adm-01',
    titulo: 'Gestión Tarifaria, Facturación y Auditoría ISO 50001',
    categoria: 'metas_enpi',
    rolesPermitidos: ['admin', 'ingeniero'],
    resumen:
      'Monitoreo de recargos tarifarios por reactiva e indicadores clave (EnPI kWh/unidad producida).',
    puntosClave: [
      'Evaluación de la curva de carga diaria contra la potencia máxima contratada con la distribuidora.',
      'Cálculo del costo evitado por optimización de arranque en vacío.',
      'Preparación de evidencias para auditorías de seguimiento ISO 50001.',
    ],
    accionesInmediatas: [
      `Auditar mensualmente las facturas eléctricas contra las mediciones acumuladas del sistema ${MARCA.nombreCorto}.`,
      'Revisar el cumplimiento del plan de acción energético de la organización.',
    ],
    referenciaIso: 'Cláusula 9.1 - Seguimiento, Medición, Análisis y Evaluación',
  },
  {
    id: 'sge-diag-01',
    titulo: 'Diagnóstico Energético PAC & Línea de Base: Consumo de Base',
    categoria: 'metas_enpi',
    rolesPermitidos: ['operador', 'mantenimiento', 'ingeniero', 'admin'],
    resumen:
      'Auditoría inicial PAC: gran parte del consumo puede corresponder a una base permanente en vacío (transformadores e instalaciones auxiliares) que conviene identificar y reducir.',
    puntosClave: [
      'Identificar y reducir picos de demanda excepcionales acotados a pocas horas al mes.',
      'Cuantificar el consumo no productivo de base permanente a erradicar o mitigar.',
      'Revisar la potencia convenida contratada para eliminar sobrecostos de capacidad.',
    ],
    accionesInmediatas: [
      'En paradas prolongadas, evaluar con personal electricista habilitado la desconexión de transformadores en vacío y bancos secundarios.',
      'Supervisar en PowerChart que el piso de potencia nocturno no exceda el consumo de base esperado.',
    ],
    referenciaIso: 'ISO 50002 / Cláusula 6.5 ISO 50001 (Revisión Energética Inicial)',
  },
  {
    id: 'sge-ome-cargas-01',
    titulo: 'OME: Control Automático de Cargas y Preenfriado en Equipos de Gran Carga',
    categoria: 'operacion',
    rolesPermitidos: ['operador', 'mantenimiento', 'ingeniero'],
    resumen:
      'Propuesta de mejora PAC: alivio y escalonamiento de cargas térmicas para evitar picos en horario de punta tarifaria (18:00 a 23:00).',
    puntosClave: [
      'Programación de preenfriado antes del horario pico para acumular inercia térmica.',
      'Secuencia de parada y alivio automático de cargas secundarias al arrancar equipos de gran demanda.',
    ],
    accionesInmediatas: [
      'Activar ciclo de preenfriado 30 minutos antes del inicio de un proceso de alta demanda.',
      'Evitar coincidencia de arranque de hornos de secado con compresor de respaldo.',
    ],
    referenciaIso: 'Cláusula 8.1 - Control Operacional de Usos Significativos (USE)',
  },
]
