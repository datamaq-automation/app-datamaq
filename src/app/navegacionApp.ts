export interface EnlaceNav {
  to: string
  etiqueta: string
  dataTestMovil: string
  /** Nombres de ruta en los que el enlace se marca activo (las rutas con planta no se anidan). */
  rutas: string[]
}

/**
 * Construye los enlaces de navegación principal manteniendo la planta activa en la ruta cuando existe.
 */
export function construirEnlacesNav(
  plantaRuta: string | null,
  plantaActiva: string | null = null,
): EnlaceNav[] {
  const base = plantaRuta ? `/plantas/${encodeURIComponent(plantaRuta)}` : null
  const plantaFacturas = plantaRuta ?? plantaActiva
  return [
    {
      to: base ?? '/',
      etiqueta: 'Dashboard',
      dataTestMovil: 'link-movil-dashboard',
      rutas: ['dashboard', 'planta', 'dashboard-dispositivo', 'dashboard-nodo'],
    },
    {
      to: '/dispositivos',
      etiqueta: 'Dispositivos',
      dataTestMovil: 'link-movil-dispositivos',
      rutas: ['dispositivos'],
    },
    {
      to: base ? `${base}/maquinas` : '/maquinas',
      etiqueta: 'Máquinas Registradas',
      dataTestMovil: 'link-movil-maquinas',
      rutas: ['maquinas-entrada', 'maquinas-planta'],
    },
    {
      to: base ? `${base}/analisis-cargas` : '/cargas',
      etiqueta: 'Desglose de Consumo',
      dataTestMovil: 'link-movil-cargas',
      rutas: ['cargas-entrada-legacy', 'cargas-planta-analisis', 'cargas-dispositivo-analisis'],
    },
    {
      to: base ? `${base}/unifilar` : '/unifilar',
      etiqueta: 'Unifilar',
      dataTestMovil: 'link-movil-unifilar',
      rutas: ['unifilar-entrada', 'unifilar'],
    },
    {
      // Facturas no tiene ruta sin planta: fuera de una, usa la planta activa.
      to: plantaFacturas ? `/plantas/${encodeURIComponent(plantaFacturas)}/facturas` : '/',
      etiqueta: 'Facturas',
      dataTestMovil: 'link-movil-facturas',
      rutas: ['facturas'],
    },
    {
      to: '/asistente',
      etiqueta: 'Asistente',
      dataTestMovil: 'link-movil-asistente',
      rutas: ['asistente'],
    },
  ]
}

export function esEnlaceNavActivo(routeName: unknown, enlace: EnlaceNav): boolean {
  return typeof routeName === 'string' && enlace.rutas.includes(routeName)
}
