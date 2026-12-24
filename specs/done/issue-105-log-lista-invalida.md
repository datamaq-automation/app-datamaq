# SPEC — Diagnóstico de `contrato:lista_invalida`: el log debe decir qué llegó

**Estado:** terminada

> **Documento:** `specs/done/issue-105-log-lista-invalida.md`
> **Versión:** `1.0.1`
> **Estado al escribirla:** `aprobada` (por `app-datamaq-36`, orquestador por indicación del dueño, 2026-11-01)
> **Historial:** `1.0.1` (2026-11-01) — ajuste de privacidad: `vistaPrevia` solo si el texto parece
> HTML; para el resto de los textos se registran `largo` y `primerCaracter`, nunca contenido.
> **Fecha:** `2026-11-01`
> **Issue:** `datamaq-automation/datamaq#105`
> **Archivo de producto:** `src/core/schemas/parseo.ts` (`parsearLista`)

---

## 1. Contexto y Problema

El Issue #105 reportó, con el build `44f8e5a` de `develop`, `contrato:lista_invalida` en `plantas`
("la respuesta llega como `string`") y timeouts en `/api/v1/dispositivos` y
`/api/v1/plantas/<id>/unifilar`.

Verificación del 2026-11-01 (solo lectura, sin credenciales):

- **Latencia:** `api-dev` responde en 0,10–0,23 s directo y en 0,17–0,19 s a través del proxy de Vite
  (`/health` 200, base y MQTT conectados). Los timeouts no se reproducen; coincide con el cierre de
  `datamaq#109` (31/10).
- **Configuración:** con `VITE_BACKEND_TARGET=dev` el proxy llega a `api-dev` (401 JSON
  `{"detail":"credenciales_invalidas"}`, `content-type: application/json`). Sin variables de entorno
  el proxy apunta a `localhost:8000`: si no hay backend local responde `500 text/plain` vacío
  (`ECONNREFUSED`), que axios trata como error y no como lista.
- **Contrato:** `parsearLista` rechaza correctamente un valor que no es lista. Lo que falta es el
  dato para saber **qué** llegó: hoy el log solo dice `tipoRecibido: "string"`. No distingue entre
  un `index.html` (fallback de SPA sin proxy `/api`), un JSON truncado que axios deja como texto
  (`silentJSONParsing`) o un JSON que es un string. Sin esa información el Issue no se puede cerrar
  por causa, y la próxima ocurrencia queda igual de ciega.

## 2. Criterios de Aceptación (Gherkin)

### Escenario 1: respuesta de texto con aspecto de HTML

- **Dado** que `parsearLista` recibe un `string` que empieza con `<!doctype` o `<html` (sin importar
  mayúsculas ni espacios iniciales),
- **Cuando** valida la lista,
- **Entonces** loguea `contrato:lista_invalida` con `tipoRecibido: "string"`, `pareceHtml: true`,
  `largo`, `primerCaracter` (`<`) y `vistaPrevia` (primeros 120 caracteres),
- **Y** lanza el mismo `Error("Respuesta inesperada del backend (<contexto>)")` de hoy.

### Escenario 2: respuesta de texto que no es HTML

- **Dado** un `string` que no parece HTML (por ejemplo un JSON truncado que axios dejó como texto),
- **Entonces** el log trae `pareceHtml: false`, `largo` (longitud del texto recibido) y
  `primerCaracter` (primer carácter que no sea espacio en blanco: `[`, `{`, `"`…; vacío si el texto
  es vacío o solo espacios),
- **Y** el log **no** incluye `vistaPrevia` ni ningún fragmento del contenido.

### Escenario 3: objeto o valor no lista

- **Dado** un objeto (p. ej. un envoltorio `{ items: [...] }`) o `null`/`undefined`,
- **Entonces** el log trae `tipoRecibido` y, si es un objeto, `claves` (solo los nombres, máximo 10),
  sin valores.

### Restricción de privacidad

`logError` sale también en producción, y un JSON truncado puede traer datos reales (nombres de
plantas, emails en un listado de usuarios). Por eso `vistaPrevia` (120 caracteres) existe **solo**
cuando el texto parece HTML (la página de la SPA, sin datos del backend). Para cualquier otro texto
se registran únicamente `largo` y `primerCaracter`, que bastan para distinguir las tres hipótesis
(HTML de la SPA `<`, JSON truncado `[`/`{`, JSON que es un string `"`). De los objetos solo se
registran nombres de claves. El mensaje que ve el usuario no cambia. Ver
`decisions/2026-10-31_logger-info-visible-en-produccion` (#49) del repo padre.

## 3. Matriz de Pruebas (TDD RED → GREEN)

`tests/unit/parseoLista.test.ts` (espía de `console.error`, mismo patrón que el test de `warn`):

1. `it('con un string HTML loguea pareceHtml=true, largo, primerCaracter y una vista previa de 120 caracteres')`
2. `it('con un string que no es HTML loguea largo y primerCaracter y no incluye vistaPrevia ni contenido')`
3. `it('con un objeto loguea solo los nombres de sus claves, sin valores')`
4. `it('sigue lanzando el error legible en los tres casos')`

## 4. Fuera de alcance

- Cambiar el contrato, el proxy, `vite.proxy.ts` o `scripts/dev-api-dev.mjs`.
- Tocar `datamaq-telemetry` ni la VPS.
- Corregir `docs/entornos.md` del repo padre (indica `VITE_API_URL=https://api-dev…`, que quedó
  desactualizado tras `decisions/2026-10-29_proxy-vite-api-dev.md`) (repo padre): se reporta al padre.

## 5. Criterios del Gauntlet

`npm run gauntlet` verde (lint, `vue-tsc`, Prettier, `test_architecture.mjs`, Vitest ≥85 %, build).
