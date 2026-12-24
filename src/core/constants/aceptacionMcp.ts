/**
 * Textos de aceptación de datos del conector MCP (Issue #52).
 *
 * Los usan la guía de conexión (`features/perfil`) y la pantalla de autorización OAuth
 * (`features/oauth`). Viven en `core/` porque `features/` no puede importarse entre sí.
 *
 * El rol que se lee de `authStore` solo elige qué texto mostrar. No es un control de seguridad:
 * el acceso a los datos lo decide el backend por el token y sus claims.
 */

/** Texto del cliente. Formulación aprobada por el dueño (decisions/2026-10-18_base-legal-datos-de-terceros-mcp.md) (repo padre). */
export const TEXTO_ACEPTACION_CLIENTE =
  'El MCP entrega a la IA del cliente solo datos de su propia organización: consumos, potencias, alertas, nombres de plantas, máquinas y dispositivos, e información de negocio que el propio cliente declaró (canvas de 9 bloques). No entrega dirección ni coordenadas. El cliente conecta su IA por decisión propia y acepta un texto que le informa qué datos salen.'

/** Texto del superadmin: recibe datos de todas las organizaciones (regla del dueño, 2026-10-18). */
export const TEXTO_ACEPTACION_SUPERADMIN =
  'La IA que conectes recibe datos de todas las organizaciones de DataMaq: consumos, potencias, alertas, nombres de plantas, máquinas y dispositivos, e información de negocio que cada cliente declaró (canvas de 9 bloques). No entrega dirección ni coordenadas. El proveedor de IA que elijas trata estos datos bajo sus propios términos.'

/**
 * Alcance del permiso que concede la conexión.
 * Hoy el backend no impone el scope (Issues #46 y #54): no se promete «solo lectura» ni otra garantía.
 * Si el dueño cambia la formulación, se cambia solo esta constante.
 */
export const ALCANCE_PERMISO_MCP =
  'Esta conexión permite a la IA recibir los datos descritos en este texto.'

/** Elige el texto de aceptación según el rol de la sesión local. */
export function textoAceptacionPorRol(rol: string | null | undefined): string {
  return rol?.trim().toLowerCase() === 'superadmin'
    ? TEXTO_ACEPTACION_SUPERADMIN
    : TEXTO_ACEPTACION_CLIENTE
}
