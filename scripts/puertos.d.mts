export interface Puertos {
  app: number
  roles: number
}
export const PUERTOS_POR_DEFECTO: Puertos
export function resolverPuertos(raiz?: string): Puertos & { esWorktree: boolean }
