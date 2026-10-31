import { describe, expect, it } from 'vitest'

import {
  DEFAULT_DEV_API_URL,
  DEFAULT_LOCAL_API_URL,
  DEFAULT_LOCAL_WS_URL,
  DEFAULT_PROD_API_URL,
  DEFAULT_PROD_WS_URL,
  resolverProxyConfig,
} from '../../vite.proxy'

describe('resolverProxyConfig', () => {
  it('expone constantes de targets por defecto', () => {
    expect(DEFAULT_LOCAL_API_URL).toBe('http://localhost:8000')
    expect(DEFAULT_LOCAL_WS_URL).toBe('ws://localhost:8000')
    expect(DEFAULT_DEV_API_URL).toBe('https://api-dev.datamaq.com.ar')
    expect(DEFAULT_PROD_API_URL).toBe('https://api.datamaq.com.ar')
    expect(DEFAULT_PROD_WS_URL).toBe('wss://api.datamaq.com.ar')
  })

  it('target dev apunta a api-dev por HTTPS público, /api y /ws en el mismo destino (#39)', () => {
    const proxy = resolverProxyConfig('dev', { VITE_BACKEND_TARGET: 'dev' })

    expect(proxy['/api']?.target).toBe(DEFAULT_DEV_API_URL)
    expect(proxy['/api']?.secure).toBe(true)
    expect(proxy['/ws']?.target).toBe(DEFAULT_DEV_API_URL)
    expect(proxy['/ws']?.ws).toBe(true)
  })

  it('target dev respeta VITE_DEV_API_URL', () => {
    const proxy = resolverProxyConfig('dev', {
      VITE_BACKEND_TARGET: 'dev',
      VITE_DEV_API_URL: 'https://otro-staging.example.test',
    })

    expect(proxy['/api']?.target).toBe('https://otro-staging.example.test')
    expect(proxy['/ws']?.target).toBe('https://otro-staging.example.test')
  })

  it('resuelve el backend local por defecto cuando mode es development', () => {
    const proxy = resolverProxyConfig('development', {})

    expect(proxy['/api']).toBeDefined()
    expect(proxy['/api']?.target).toBe('http://localhost:8000')
    expect(proxy['/api']?.changeOrigin).toBe(true)

    expect(proxy['/ws']).toBeDefined()
    expect(proxy['/ws']?.target).toBe('ws://localhost:8000')
    expect(proxy['/ws']?.ws).toBe(true)
  })

  it('resuelve el backend local cuando mode es local', () => {
    const proxy = resolverProxyConfig('local', {})

    expect(proxy['/api']?.target).toBe('http://localhost:8000')
    expect(proxy['/ws']?.target).toBe('ws://localhost:8000')
  })

  it('resuelve el backend de producción cuando mode es prod', () => {
    const proxy = resolverProxyConfig('prod', {})

    expect(proxy['/api']?.target).toBe('https://api.datamaq.com.ar')
    expect(proxy['/api']?.changeOrigin).toBe(true)
    expect(proxy['/api']?.cookieDomainRewrite).toBe('')
    expect(proxy['/api']?.secure).toBe(true)

    expect(proxy['/ws']?.target).toBe('wss://api.datamaq.com.ar')
    expect(proxy['/ws']?.ws).toBe(true)
  })

  it('permite sobrescribir targets mediante variables de entorno', () => {
    const proxy = resolverProxyConfig('custom', {
      VITE_BACKEND_TARGET: 'custom',
      VITE_LOCAL_API_URL: 'http://127.0.0.1:8888',
      VITE_LOCAL_WS_URL: 'ws://127.0.0.1:8888',
    })

    expect(proxy['/api']?.target).toBe('http://127.0.0.1:8888')
    expect(proxy['/ws']?.target).toBe('ws://127.0.0.1:8888')
  })

  it('respeta VITE_BACKEND_TARGET=prod independientemente del mode', () => {
    const proxy = resolverProxyConfig('development', {
      VITE_BACKEND_TARGET: 'prod',
    })

    expect(proxy['/api']?.target).toBe('https://api.datamaq.com.ar')
    expect(proxy['/ws']?.target).toBe('wss://api.datamaq.com.ar')
  })

  it('el hook configure remueve Secure, Domain y suaviza SameSite para permitir auth en IP local/Tailscale', () => {
    const proxy = resolverProxyConfig('prod', {})
    const apiConfig = proxy['/api']
    expect(apiConfig?.configure).toBeDefined()

    interface MockProxyRes {
      headers: Record<string, string[] | string | undefined>
    }

    let proxyResHandler: ((proxyRes: MockProxyRes) => void) | undefined
    const mockProxy = {
      on: (event: string, handler: (proxyRes: MockProxyRes) => void) => {
        if (event === 'proxyRes') proxyResHandler = handler
      },
    }

    apiConfig?.configure?.(mockProxy as never, {} as never)
    expect(proxyResHandler).toBeDefined()

    const mockProxyRes: MockProxyRes = {
      headers: {
        'set-cookie': [
          'datamaq_token=tok123; Domain=api.datamaq.com.ar; Path=/; SameSite=Strict; Secure; HttpOnly',
        ],
      },
    }

    proxyResHandler!(mockProxyRes)

    expect(mockProxyRes.headers['set-cookie']).toEqual([
      'datamaq_token=tok123; Path=/; SameSite=Lax; HttpOnly',
    ])
  })
})
