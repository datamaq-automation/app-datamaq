/**
 * Punto de entrada de marca para el código de runtime de la SPA (resuelve `VITE_MARCA` vía
 * `import.meta.env`, solo disponible en contexto Vite/navegador). Los datos de marca en sí viven
 * en `marcas.ts` (sin `import.meta.env`), que también consume `vite.config.ts` en build-time.
 */
export type { ConfiguracionMarca } from '@/shared/config/marcas'
import { resolverMarca } from '@/shared/config/marcas'

export const MARCA = resolverMarca(import.meta.env.VITE_MARCA)
