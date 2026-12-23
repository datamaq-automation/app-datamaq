import type { ClaveMenu, VistaRol } from '@/app/vistasPorRol'

export interface EnlaceNav {
  clave: ClaveMenu
  to: string
  etiqueta: string
  dataTestMovil: string
  /** Nombres de ruta en los que el enlace se marca activo (las rutas con planta no se anidan). */
  rutas: string[]
}

const ENLACE_PLANTAS: EnlaceNav = {
  clave: 'plantas',
  to: '/plantas',
  etiqueta: 'Plantas',
  dataTestMovil: 'link-movil-plantas',
  rutas: ['plantas'],
}

/**
 * Construye los enlaces de navegación principal manteniendo la planta activa en la ruta cuando existe.
 * Con `vista`, solo los de ese rol, en su orden y con sus etiquetas.
 */
export function construirEnlacesNav(
  plantaRuta: string | null,
  plantaActiva: string | null = null,
  vista: VistaRol | null = null,
): EnlaceNav[] {
  const base = plantaRuta ? `/plantas/${encodeURIComponent(plantaRuta)}` : null
  const plantaFacturas = plantaRuta ?? plantaActiva
  const enlaces: EnlaceNav[] = [
    {
      to: base ?? '/',
      clave: 'dashboard',
      etiqueta: 'Dashboard',
      dataTestMovil: 'link-movil-dashboard',
      rutas: ['dashboard', 'planta', 'dashboard-dispositivo', 'dashboard-nodo'],
    },
    {
      to: '/dispositivos',
      clave: 'dispositivos',
      etiqueta: 'Dispositivos',
      dataTestMovil: 'link-movil-dispositivos',
      rutas: ['dispositivos'],
    },
    {
      to: base ? `${base}/maquinas` : '/maquinas',
      clave: 'maquinas',
      etiqueta: 'Máquinas Registradas',
      dataTestMovil: 'link-movil-maquinas',
      rutas: ['maquinas-entrada', 'maquinas-planta'],
    },
    {
      to: base ? `${base}/analisis-cargas` : '/cargas',
      clave: 'cargas',
      etiqueta: 'Desglose de Consumo',
      dataTestMovil: 'link-movil-cargas',
      rutas: ['cargas-entrada-legacy', 'cargas-planta-analisis', 'cargas-dispositivo-analisis'],
    },
    {
      to: base ? `${base}/unifilar` : '/unifilar',
      clave: 'unifilar',
      etiqueta: 'Unifilar',
      dataTestMovil: 'link-movil-unifilar',
      rutas: ['unifilar-entrada', 'unifilar'],
    },
    {
      // Facturas no tiene ruta sin planta: fuera de una, usa la planta activa.
      to: plantaFacturas ? `/plantas/${encodeURIComponent(plantaFacturas)}/facturas` : '/',
      clave: 'facturas',
      etiqueta: 'Facturas',
      dataTestMovil: 'link-movil-facturas',
      rutas: ['facturas'],
    },
    {
      to: plantaRuta ? `/asistencia?planta=${encodeURIComponent(plantaRuta)}` : '/asistencia',
      clave: 'asistencia',
      etiqueta: 'Asistencia técnica',
      dataTestMovil: 'link-movil-asistencia',
      rutas: ['asistencia', 'asistencia-caso', 'asistencia-conversacion'],
    },
  ]
  if (!vista) return enlaces
  return vista.menu.flatMap(({ clave, etiqueta }) => {
    const enlace =
      clave === 'plantas' ? ENLACE_PLANTAS : enlaces.find((candidato) => candidato.clave === clave)
    return enlace ? [{ ...enlace, etiqueta }] : []
  })
}

export function esEnlaceNavActivo(routeName: unknown, enlace: EnlaceNav): boolean {
  return typeof routeName === 'string' && enlace.rutas.includes(routeName)
}
