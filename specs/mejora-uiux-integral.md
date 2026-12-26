# Mejora integral de UI/UX de app-datamaq

**Estado:** resuelta en este repo · quedan los pendientes de la sección 5. Capturas: `docs/capturas/issue-286-antes-despues.png`.

**Issue:** `datamaq-automation/0-datamaq-orquestador#286` · **Fecha:** 2026-12-22 · **Estado al escribirla:** aprobada por el dueño
(el `/goal` del 2026-12-22 aprueba la spec dentro de este alcance).

## 1. Objetivo y contexto

Que login, dashboard (planta, nodo y dispositivo), unifilar, desglose de consumo, máquinas, facturas, dispositivos,
perfil y asistente se lean y se operen bien en 360, 768 y 1440 px.

**Método.** Dos fuentes: la app contra `api-dev` con la sesión del dueño (dashboard, unifilar, cargas y facturas de una
planta real anonimizada) y una auditoría automática con la API simulada (`tests/e2e/accesibilidad.spec.ts`): 11
pantallas en los estados normal, vacío, error y dato desactualizado, en los tres anchos. Marco: heurísticas de Nielsen
(N1–N10), WCAG 2.1 AA, `docs/guia-estilo-isa-101.md` y `docs/ergonomia-iso-9241.md`.

**Punto de partida.** 41 de 41 casos con violaciones axe serias o críticas. Ninguno con desborde horizontal de página.

**Fuera de alcance.** Otros repos, `main`, deploy, VPS, `.env`, precios, textos legales y marca. Ningún cálculo se mueve
del backend al frontend.

## 2. Hallazgos y solución

Bloques: **A** contraste y semántica · **B** estado en vivo · **C** unifilar · **D** desglose de consumo ·
**E** facturas · **F** gráficos · **G** navegación, tablas y textos · **W** enlace WebSocket.

| #   | Sev.  | Pantalla                     | Evidencia                                                                                                                                | Principio                       | Solución                                                                                         | Bloque     |
| --- | ----- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------ | ---------- |
| 1   | Alta  | Todas                        | «Fuera de línea» y «Reconectando» se alternan: el backend acepta el WebSocket y lo cierra a los 20 ms, y cada intento reinicia la espera | N1                              | El enlace se da por activo a los 3 s o con el primer mensaje; los reintentos no cambian el aviso | W          |
| 2   | Alta  | Todas                        | Texto blanco sobre naranja: 2,87:1                                                                                                       | WCAG 1.4.3                      | Texto oscuro (`on-primary`), 6,67:1. El naranja de marca no cambia                               | A          |
| 3   | Alta  | Todas                        | Rojo, y naranja en tema claro, bajo 4,5:1 sobre su fondo tenue                                                                           | WCAG 1.4.3                      | Tono propio para texto (`--text-color-dm-*`)                                                     | A          |
| 4   | Alta  | Dashboard                    | Series apagadas de la leyenda: 2,05:1                                                                                                    | WCAG 1.4.3, 1.4.1               | Contraste pleno, tachado, borde punteado y `aria-pressed`                                        | A          |
| 5   | Alta  | Todas                        | 14 clases `dm-*` sin token en el tema: el estilo se pierde en silencio (el nivel ISA-101 activo no se distinguía)                        | N4                              | Tokens definidos y un test que lo exige                                                          | A          |
| 6   | Alta  | Dashboard                    | Pestañas sin `tablist`, tablas con scroll sin foco, medidores SVG sin nombre, nombre accesible distinto del visible en «Mi Cuenta»       | WCAG 1.1.1, 1.3.1, 2.1.1, 2.5.3 | Roles, foco y nombres corregidos                                                                 | A          |
| 7   | Alta  | Dashboard, Dispositivos      | A las 22:34 se lee «10:34:12», sin a. m./p. m.                                                                                           | N2                              | Reloj de 24 h                                                                                    | B          |
| 8   | Alta  | Dashboard                    | El gráfico dice «En vivo» con el enlace caído o sin datos nuevos                                                                         | N1, ISA-101                     | «Sin datos en vivo»                                                                              | B          |
| 9   | Alta  | Unifilar                     | Diagrama corrido y cortado; en 360 px el lienzo se ve vacío y no se puede arrastrar con el dedo                                          | N1, N7                          | Encuadre sobre lo dibujado, inicio legible y arrastre táctil                                     | C          |
| 10  | Alta  | Unifilar                     | Nodos solo con mouse                                                                                                                     | WCAG 2.1.1, 4.1.2               | Botones con foco, Enter y Espacio                                                                | C          |
| 11  | Alta  | Unifilar                     | «Topología en Vivo», «Trifásica» y «13.2 / 0.4 kV» escritos fijos, aunque el dato no llegue o sea otro                                   | N1                              | Se quitan los dos primeros; la relación sale de la placa                                         | C          |
| 12  | Alta  | Desglose                     | «No atribuido» contado dos veces: la torta pasa del 100 % y suma un aparato inexistente                                                  | N1                              | Se muestra una sola vez y no cuenta como aparato                                                 | D          |
| 13  | Media | Dashboard                    | Enlace caído avisado dos veces, con dos botones «Reconectar»                                                                             | N8                              | Un aviso y un botón                                                                              | B          |
| 14  | Media | Dashboard                    | «Potencia Activa 3Φ (Pot III)» en un medidor monofásico                                                                                  | N2                              | «Potencia activa»                                                                                | B          |
| 15  | Media | Unifilar                     | Los nombres se salen de su caja                                                                                                          | N8                              | La caja crece con el nombre; desde 26 caracteres se recorta y el completo queda en el título     | C          |
| 16  | Media | Desglose                     | Título distinto del menú y debajo del selector; «Residual Honesto», «determinista»; pestañas sin rol                                     | N2, N4, WCAG 4.1.2              | Título primero, textos claros, `tablist`/`tabpanel`                                              | D          |
| 17  | Media | Facturas                     | Abre con un formulario deshabilitado que habla de «parseo» y «commit»; los datos van después                                             | N2, N8                          | Datos primero, carga al final, texto sin jerga                                                   | E          |
| 18  | Media | Facturas                     | «Costo estimado» vacío sin explicación; título repetido en capacidad convenida                                                           | N1, N8                          | Mensaje de sin datos; un solo título                                                             | E          |
| 19  | Media | Dashboard, Facturas          | Rótulos de ejes aplastados en 360 px y estirados en 1440                                                                                 | WCAG 1.4.12, ISO 9241-125       | El lienzo toma el tamaño real del contenedor                                                     | F          |
| 20  | Media | Dashboard                    | Rótulos «Punta» y «Fuera de punta» encimados cuando los límites coinciden                                                                | N8                              | Uno arriba y otro abajo de la línea                                                              | F          |
| 21  | Media | Todas                        | Página actual poco visible en el menú y sin marcar en el móvil; botón de menú de 36 px                                                   | N1, ISO 9241-410                | Barra, fondo y `aria-current`; 48 px                                                             | G          |
| 22  | Media | Varias                       | Dashboard, Facturas, Máquinas y Asistente sin `h1`; dos `main` en Login y Perfil                                                         | WCAG 1.3.1, 2.4.6               | Un `h1` y un `main` por pantalla                                                                 | A, B, E, G |
| 23  | Media | Dispositivos                 | Filas solo con mouse, acciones de 28 px fuera de la vista en 360 px, «online», «Activo» junto a «Estado»                                 | WCAG 2.1.1, N2                  | Nombre como botón, 48 px, columnas secundarias desde 768 px, «En línea», «Habilitado»            | G          |
| 24  | Media | Asistente                    | «En línea» y «en desarrollo» a la vez; la versión tapa el campo de texto                                                                 | N1, N8                          | «En desarrollo»; versión visible desde 1024 px                                                   | G          |
| 25  | Media | Todas, sin planta en la ruta | «Facturas» lleva al inicio                                                                                                               | N4                              | Usa la planta activa                                                                             | G          |
| 26  | Baja  | Varias                       | Emojis como íconos                                                                                                                       | N4                              | Íconos propios (`BaseIcono`); se quitan los que solo repetían el texto                           | #286       |
| 27  | Baja  | Dashboard                    | Recuadro del selector de topología con mucho vacío                                                                                       | N8                              | Selector de una línea (`specs/ui-por-rol.md`); el diagrama toma el alto de sus niveles           | #286       |
| 28  | Media | Dashboard                    | Tabla de fases más ancha que su tarjeta: en 360 px potencia y FP quedan hasta 386 px afuera                                              | N1, N6                          | Dos renglones por fase según el ancho de la tarjeta, con rótulo en cada valor                    | #11        |

## 3. Matriz de tests

| Hallazgos           | Test                                                                         |
| ------------------- | ---------------------------------------------------------------------------- |
| 1                   | `tests/unit/websocket.test.ts`                                               |
| 2, 3, 5             | `tests/unit/tokensContraste.test.ts`                                         |
| 4, 6, 22 y desborde | `tests/e2e/accesibilidad.spec.ts`                                            |
| 7, 8, 13, 14        | `tests/component/uiux/estadoEnVivo.spec.ts`                                  |
| 9, 10, 11, 15       | `tests/component/uiux/unifilarAccesible.spec.ts`                             |
| 12, 16              | `tests/component/uiux/desgloseConsumo.spec.ts`                               |
| 17, 21, 23, 24, 25  | `tests/component/uiux/pantallasYNavegacion.spec.ts`                          |
| 18                  | `tests/component/CostoEstimadoFacturaCard.spec.ts`                           |
| 19, 20              | `tests/unit/charts/layoutAdaptable.test.ts`                                  |
| 26                  | `tests/unit/sinEmojis.test.ts`, `tests/e2e/topologia.spec.ts`                |
| 27                  | `tests/e2e/topologia.spec.ts`                                                |
| 28                  | `tests/e2e/tablaFases.spec.ts`, `tests/component/PhaseReadingsTable.spec.ts` |

## 4. Criterios de aceptación

- Ninguna pantalla del alcance con desborde horizontal ni violaciones axe serias o críticas en 360, 768 y 1440 px.
- `npm run gauntlet` y `npm run test:e2e` en verde sobre `develop` actualizado.
- Hallazgos altos y medios resueltos por PR, o en la lista de pendientes con su motivo.

## 5. Pendientes fuera de este repo o que requieren una decisión

| Tema                                                                                                                  | Depende de           |
| --------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `api-dev` cierra el WebSocket desde `localhost:5173` (`1008 origin_no_permitido`): en desarrollo no hay datos en vivo | Backend/DevOps       |
| Factor de potencia 0,85 con P = 1,14 kW y Q = 188 VAR: no son coherentes entre sí                                     | Backend              |
| La lectura se marca «Obsoleto» a los 30 s aunque el medidor informe cada 5 min                                        | Decisión de producto |
| Mantener visible o no «Subir factura», hoy deshabilitado                                                              | Decisión de producto |
| El refresco de la base anonimizada borra la cuenta del dueño en staging                                               | DevOps               |
