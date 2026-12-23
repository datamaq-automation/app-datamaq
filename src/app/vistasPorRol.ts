import type { RolUsuario } from '@/core/types/auth'

/** Entradas del menú principal (ver `construirEnlacesNav`). */
export type ClaveMenu =
  | 'plantas'
  | 'dashboard'
  | 'dispositivos'
  | 'maquinas'
  | 'cargas'
  | 'unifilar'
  | 'facturas'
  | 'asistencia'

export interface VistaRol {
  /** Nombre del rol en pantalla. */
  nombre: string
  /** Primera pantalla: el equipo, el resumen de la planta o la lista de plantas. */
  inicio: 'equipo' | 'resumen' | 'plantas'
  /** Entradas del menú, en orden, con la etiqueta que usa ese rol. */
  menu: { clave: ClaveMenu; etiqueta: string }[]
  /** Rutas a las que no entra, tampoco escribiendo la URL. */
  rutasVedadas: readonly string[]
  /** Si el detalle técnico arranca abierto. `null`: lo decide cada pantalla. */
  detalleAbierto: boolean | null
}

const TECNICO: VistaRol = {
  nombre: 'Técnico de mantenimiento',
  inicio: 'equipo',
  menu: [
    { clave: 'dashboard', etiqueta: 'Dashboard' },
    { clave: 'unifilar', etiqueta: 'Unifilar' },
    { clave: 'maquinas', etiqueta: 'Máquinas' },
    { clave: 'dispositivos', etiqueta: 'Dispositivos' },
    { clave: 'asistencia', etiqueta: 'Asistencia técnica' },
  ],
  rutasVedadas: ['facturas'],
  detalleAbierto: true,
}

const GERENTE: VistaRol = {
  nombre: 'Gerente o dueño',
  inicio: 'resumen',
  menu: [
    { clave: 'dashboard', etiqueta: 'Resumen' },
    { clave: 'facturas', etiqueta: 'Facturas' },
    { clave: 'cargas', etiqueta: 'Desglose' },
    { clave: 'asistencia', etiqueta: 'Asistencia técnica' },
  ],
  rutasVedadas: [],
  detalleAbierto: false,
}

const DATAMAQ: VistaRol = {
  nombre: 'DataMaq',
  inicio: 'plantas',
  menu: [
    { clave: 'plantas', etiqueta: 'Plantas' },
    { clave: 'dashboard', etiqueta: 'Dashboard' },
    { clave: 'dispositivos', etiqueta: 'Dispositivos' },
    { clave: 'maquinas', etiqueta: 'Máquinas' },
    { clave: 'cargas', etiqueta: 'Desglose' },
    { clave: 'unifilar', etiqueta: 'Unifilar' },
    { clave: 'facturas', etiqueta: 'Facturas' },
    { clave: 'asistencia', etiqueta: 'Asistencia técnica' },
  ],
  rutasVedadas: [],
  detalleAbierto: null,
}

export function vistasPorRolHabilitadas(): boolean {
  return import.meta.env.VITE_FEATURE_VISTAS_POR_ROL === 'true'
}

/**
 * Vista del rol (specs/ui-por-rol.md), o `null` con la variable apagada: todos ven lo mismo.
 * Un rol desconocido recibe la vista más restringida. Es solo presentación: el permiso real lo
 * aplica el backend.
 */
export function vistaDeRol(rol: RolUsuario | null): VistaRol | null {
  if (!vistasPorRolHabilitadas()) return null
  if (rol === 'superadmin') return DATAMAQ
  return rol === 'admin' ? GERENTE : TECNICO
}
