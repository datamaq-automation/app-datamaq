import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as tokensMcpService from '@/core/services/tokensMcp'
import { useConectarMcp } from '@/shared/ui/useConectarMcp'

describe('shared/ui/useConectarMcp', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(tokensMcpService, 'listarTokensMcp').mockResolvedValue([])
  })

  it('inyecta token secreto recién generado en snippets JSON y CLI', async () => {
    vi.spyOn(tokensMcpService, 'crearTokenMcp').mockResolvedValue({
      id: 't1',
      nombre: 'Oficina',
      prefijo: 'dmk_live_1234',
      token_secreto: 'dmk_live_secreto_ok',
    })
    const state = useConectarMcp(ref(false))
    state.nombreNuevoToken.value = 'Oficina'

    await state.manejarCrearToken()

    expect(state.tokenSecretoGenerado.value).toBe('dmk_live_secreto_ok')
    expect(state.jsonClaudeDesktop.value).toContain('Bearer dmk_live_secreto_ok')
    expect(state.comandoClaudeCode.value).toContain('Bearer dmk_live_secreto_ok')
  })

  it('expone errorTokens si falla la creación del token', async () => {
    vi.spyOn(tokensMcpService, 'crearTokenMcp').mockRejectedValue(new Error('Cuota alcanzada'))
    const state = useConectarMcp(ref(false))

    await state.manejarCrearToken()

    expect(state.errorTokens.value).toBe('Cuota alcanzada')
  })
})
