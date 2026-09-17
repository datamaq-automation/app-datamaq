// tests/setupTests.ts
// Supresión de ruido en stdout/stderr durante la ejecución de pruebas unitarias y de componentes.

// Silenciar advertencias conocidas y esperadas de jsdom o componentes mockeados
const originalConsoleError = console.error
const originalConsoleWarn = console.warn
const originalConsoleInfo = console.info

console.error = (...args: unknown[]) => {
  const firstArg = typeof args[0] === 'string' ? args[0] : ''
  // Filtrar logs internos esperados de [datamaq] cuando se prueban caminos de error
  if (firstArg === '[datamaq]') return
  // Filtrar AggregateError por desconexión de red simulada en jsdom
  if (args[0] instanceof Error && args[0].name === 'AggregateError') return
  if (firstArg.includes('AggregateError')) return
  originalConsoleError(...args)
}

console.warn = (...args: unknown[]) => {
  const firstArg = typeof args[0] === 'string' ? args[0] : ''
  if (firstArg === '[datamaq]') return
  if (firstArg.includes('[Vue warn]: injection') && firstArg.includes('router')) return
  originalConsoleWarn(...args)
}

console.info = (...args: unknown[]) => {
  const firstArg = typeof args[0] === 'string' ? args[0] : ''
  if (firstArg === '[datamaq]') return
  originalConsoleInfo(...args)
}

const originalConsoleLog = console.log
console.log = (...args: unknown[]) => {
  const firstArg = typeof args[0] === 'string' ? args[0] : ''
  if (firstArg === '[datamaq]') return
  originalConsoleLog(...args)
}

const originalConsoleDebug = console.debug
console.debug = (...args: unknown[]) => {
  const firstArg = typeof args[0] === 'string' ? args[0] : ''
  if (firstArg === '[datamaq]') return
  originalConsoleDebug(...args)
}
