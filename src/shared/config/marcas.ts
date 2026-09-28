/**
 * Datos puros de marca (sin `import.meta.env`): los consume tanto el runtime de la SPA
 * (`marca.ts`, vía `import.meta.env.VITE_MARCA`) como el build de Vite (`vite.config.ts`,
 * `vite.pwa.ts`, vía `loadEnv`), para no duplicar la tabla en dos lugares.
 *
 * Decisión 2026-09-27 (repo padre): un solo repo, dos builds de marca por variable de entorno.
 * Identidad visual (colores, ícono) igual en ambos builds por ahora, solo cambia el texto.
 */
export interface ConfiguracionMarca {
  /** Nombre corto: logo, header, <title>, PWA short_name. */
  nombreCorto: string
  /** Nombre completo: pantalla de login, PWA name/description. */
  nombreCompleto: string
  sitioUrl: string
  appUrl: string
  emailContacto: string
  emailPrivacidad: string
  /** Si es true, el acceso a la plataforma está restringido exclusivamente a cooperativas. */
  soloCooperativas: boolean
}

export const MARCA_COMERCIAL: ConfiguracionMarca = {
  nombreCorto: 'DataMaq',
  nombreCompleto: 'DataMaq',
  sitioUrl: 'https://datamaq.com.ar',
  appUrl: 'https://app.datamaq.com.ar',
  emailContacto: 'contacto@datamaq.com.ar',
  emailPrivacidad: 'info@datamaq.com.ar',
  soloCooperativas: false,
}

// TODO(marca-politico): confirmar si contacto@/info@cybersyn.com.ar ya existen como casillas
// reales antes de desplegar — hoy reusan las direcciones de DataMaq para no publicar un mailto
// que rebote.
export const MARCA_POLITICO: ConfiguracionMarca = {
  nombreCorto: 'SYNCO',
  nombreCompleto: 'Proyecto SYNCO - Cybersyn - Sinergia Cibernética',
  sitioUrl: 'https://cybersyn.com.ar',
  appUrl: 'https://app.cybersyn.com.ar',
  emailContacto: MARCA_COMERCIAL.emailContacto,
  emailPrivacidad: MARCA_COMERCIAL.emailPrivacidad,
  soloCooperativas: true,
}

export function resolverMarca(valor: string | undefined): ConfiguracionMarca {
  return valor === 'politico' || valor === 'cybersyn' ? MARCA_POLITICO : MARCA_COMERCIAL
}
