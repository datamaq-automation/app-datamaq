import { defineStore } from 'pinia'

import type { EstadoConexion } from '@/core/types/websocket'

export const useConexionStore = defineStore('conexion', {
  state: () => ({
    estadoConexion: 'desconectado' as EstadoConexion,
  }),
  getters: {
    conectado: (state) => state.estadoConexion === 'conectado',
    conectando: (state) => state.estadoConexion === 'conectando',
    desconectado: (state) => state.estadoConexion === 'desconectado',
  },
  actions: {
    fijarEstadoConexion(estado: EstadoConexion): void {
      this.estadoConexion = estado
    },
  },
})
