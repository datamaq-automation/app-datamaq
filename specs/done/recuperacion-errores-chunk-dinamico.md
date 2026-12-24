# Spec: Resiliencia ante Fallos de Módulos Dinámicos (Chunk Load Errors)

**Estado:** terminada

## 1. Contexto y Problema

Al desplegar una nueva versión de la aplicación en producción (VPS), Vite genera nuevos hashes de contenido para los chunks de JavaScript (ej. `ResolverRutaLegadaPage-nY_QfUyk.js`).
El flujo de despliegue (`.github/workflows/deploy.yml`) ejecutaba `rsync -az --delete`, eliminando de inmediato los chunks de versiones anteriores.

Como resultado:

1. Clientes con pestañas abiertas, Service Worker con precache en transición o sesiones existentes intentaban navegar hacia componentes cargados de forma dinámica con hashes anteriores (ej. `ResolverRutaLegadaPage-D9OHtIF5.js`).
2. El servidor responde HTTP 404 y Cloudflare cachea la respuesta errónea.
3. El navegador lanza el error `error loading dynamically imported module` (Firefox) o `Failed to fetch dynamically imported module` (Chromium) o `Importing a module script failed` (WebKit/Safari).
4. El manejador existente en `router.onError`:
   ```typescript
   if (error.message.includes(...)) {
     window.location.href = to.fullPath
   }
   ```
   fallaba silenciosamente si `to.fullPath` coincidía con la ruta actual (ej. `/`), ya que asignar `window.location.href = '/'` cuando el usuario ya se encuentra en `/` no produce recarga de página en la mayoría de los navegadores modernos.
5. `ResolverRutaLegadaPage` (2.6 kB), al ser el punto de entrada raíz (`/`, `/cargas`, `/unifilar`, `/maquinas`), estaba definido con import dinámico diferido innecesariamente, agregando un viaje de red adicional y un punto de fallo crítico en el landing inicial.

---

## 2. Matriz de Solución

| Capa                          | Medida                                                               | Beneficio                                                                                                                                                                                           |
| ----------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Punto de Entrada (Router)** | Import estático de `ResolverRutaLegadaPage` en `router/index.ts`     | Queda empaquetado en el bundle principal; la carga de la ruta raíz `/` nunca requiere fetch dinámico separado.                                                                                      |
| **Detección de Error**        | Función `esErrorModuloDinamico(error)`                               | Soporta strings de error de Firefox, Chromium y Safari/WebKit, tolerando inputs que no sean `Error`.                                                                                                |
| **Recuperación y Anti-Bucle** | `manejarErrorModuloDinamico(error, toFullPath)` con `sessionStorage` | Recarga la página (`window.location.reload()` o `window.location.assign`) una única vez para obtener el nuevo `index.html`. Si tras recargar persiste el fallo, cancela para evitar bucle infinito. |
| **Eventos Globales**          | `window.addEventListener('vite:preloadError')`                       | Captura fallos de precarga de Vite en cualquier componente dinámico de la app (no solo navegaciones de Vue Router).                                                                                 |
| **Limpieza de Flag**          | `router.afterEach`                                                   | Limpia la bandera de reintento tras una navegación completada con éxito.                                                                                                                            |
| **Pipeline CD (VPS)**         | Quitar `--delete` para `/assets/` y purgar sólo archivos > 30 días   | Mantiene retrocompatibilidad temporal para clientes con pestañas abiertas durante y después del deploy.                                                                                             |

---

## 3. Criterios de Aceptación (TDD)

### CA-1: Detección Multi-Navegador

- **Dado** un error de importación dinámico en Firefox (`error loading dynamically imported module: ...`),
- **Cuando** se evalúa con `esErrorModuloDinamico(error)`,
- **Entonces** retorna `true`.
- **Dado** un error de importación dinámico en Chromium (`Failed to fetch dynamically imported module: ...`),
- **Cuando** se evalúa con `esErrorModuloDinamico(error)`,
- **Entonces** retorna `true`.
- **Dado** un error de importación dinámico en WebKit/Safari (`Importing a module script failed`),
- **Cuando** se evalúa con `esErrorModuloDinamico(error)`,
- **Entonces** retorna `true`.
- **Dado** un error regular de JavaScript o de red genérico (`NetworkError`, `ReferenceError`),
- **Cuando** se evalúa con `esErrorModuloDinamico(error)`,
- **Entonces** retorna `false`.

### CA-2: Recarga Controlada y Protección contra Bucle Infinito

- **Dado** un error de módulo dinámico por primera vez sin bandera previa en `sessionStorage`,
- **Cuando** se invoca `manejarErrorModuloDinamico`,
- **Entonces** establece la bandera en `sessionStorage` y gatilla la recarga (`window.location.reload()` si la ruta coincide o `window.location.assign(destino)` si difiere).
- **Dado** un error recurrente con la bandera ya activa en `sessionStorage`,
- **Cuando** se invoca `manejarErrorModuloDinamico`,
- **Entonces** no vuelve a recargar, remueve la bandera de reintento y registra el error persistente en consola para evitar bucle infinito.

### CA-3: Empaquetado de Landing

- **Dado** `ResolverRutaLegadaPage` en `router/index.ts`,
- **Cuando** se compila la aplicación,
- **Entonces** está importado estáticamente e integrado en el chunk principal, evitando fallos de import dinámico en rutas de entrada raíz.
