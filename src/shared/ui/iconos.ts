/**
 * Trazos de los íconos de la app (24×24, solo contorno). Reemplazan a los emojis, que cambian de
 * forma y de color según el teléfono y no siguen el tema.
 */
export const ICONOS = {
  alerta:
    'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
  anterior: 'M15 19l-7-7 7-7',
  candado:
    'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
  cerrar: 'M6 18L18 6M6 6l12 12',
  correcto: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  engranaje:
    'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z',
  enviar: 'M12 19V5m0 0l-7 7m7-7l7 7',
  externo: 'M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14',
  rayo: 'M13 10V3L4 14h7v7l9-11h-7z',
  reloj: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
  siguiente: 'M9 5l7 7-7 7',
  terminal: 'M7 8l4 4-4 4m6 0h4',
  // Tipos de nodo del unifilar. El transformador son sus dos devanados, como en un plano.
  acometida: 'M12 3v13m0 0l-5-5m5 5l5-5M5 21h14',
  transformador: 'M17 8.5a5 5 0 11-10 0 5 5 0 0110 0zM17 15.5a5 5 0 11-10 0 5 5 0 0110 0z',
  tablero: 'M5 3h14v18H5zM9 7v4m3-4v4m3-4v4m-6 5h6',
  seccional: 'M12 3v6M7 9h10v6H7zM9 15v6m6-6v6',
  carga: 'M12 3v5m6 6.5a6 6 0 11-12 0 6 6 0 0112 0z',
} as const

export type NombreIcono = keyof typeof ICONOS
