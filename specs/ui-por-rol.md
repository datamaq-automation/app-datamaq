# UI más simple y adaptada a tres roles

**Estado:** en curso · **Falta:** encender la etapa 2 (`VITE_FEATURE_VISTAS_POR_ROL`). Antes, el backend tiene que crear el rol `admin` y responder 403 al técnico en facturas y costos, y el dueño decidir la pantalla de usuarios (sección 5). La etapa 1 está hecha.

**Aprobación:** el dueño pegó el `/goal` del 2026-12-23, que aprueba esta spec dentro de su alcance.
**Repos afectados:** `app-datamaq`. El backend (`datamaq-telemetry`) tiene un pedido aparte (sección 5).

## 1. Objetivo y contexto

La interfaz muestra todo con el mismo peso y repite datos. Medido sobre `develop` `ded55ec` con la API simulada:

| Dashboard de planta           | Antes | Meta                 |
| ----------------------------- | ----- | -------------------- |
| Elementos con borde           | 27    | 14 o menos           |
| Controles                     | 16    | 9 o menos            |
| Primera medición en 360 × 780 | No    | Visible sin deslizar |
| Tarjetas en Facturas          | 10    | —                    |

| Rol (id)     | Nombre en pantalla       | Inicio                         | Menú                                                            |
| ------------ | ------------------------ | ------------------------------ | --------------------------------------------------------------- |
| `operador`   | Técnico de mantenimiento | Dashboard del equipo           | Dashboard, Unifilar, Máquinas, Dispositivos, Asistencia técnica |
| `admin`      | Gerente o dueño          | Resumen de planta              | Resumen, Facturas, Desglose, Asistencia técnica                 |
| `superadmin` | DataMaq                  | Lista de plantas con su estado | Todo                                                            |

## 2. Reglas

1. Las alarmas y los errores se ven siempre, con cualquier rol y aunque el bloque esté plegado. La alarma lleva la fecha si no es de hoy, y la de un equipo inactivo se muestra con esa aclaración. Se resuelve desde Notificaciones o, en el teléfono, que no tiene ese panel, desde el Dashboard, con confirmación en la fila y solo si el rol puede escribir.
2. Los mismos componentes para todos los roles: cambian el orden, el menú y qué viene abierto.
3. Lo que cada uno abre o cierra se recuerda en el navegador (`localStorage`), y si no se puede guardar, la pantalla funciona igual.
4. Un dato que sale de una pantalla queda accesible en otra, salvo los importes para el técnico.
5. El técnico no ve importes ni entra a Facturas por URL. A «Asistencia técnica» sí entra: no muestra importes (`specs/asistencia-tecnica-clientes.md`). Es solo interfaz: el bloqueo real lo hace el backend.
6. El naranja se usa para marca y selección. Los valores usan color neutro o de dato, y las alertas su propio color.

7. Con el enlace activo, el estado depende de la edad de la última lectura: hasta 30 s «En vivo»; hasta 15 min «Actualizado», en tono neutro y con la edad; después «Sin datos nuevos», en tono de aviso. Los medidores informan cada 5 min y el backend los da por fuera de línea a los 15. El gráfico usa el mismo límite más el tramo que abarca cada punto.

## 3. Etapas

**Etapa 1, para todos.** Sin pestañas ISA-101 ni textos de norma o protocolo; un solo indicador de estado; topología como selector de una línea; detalle por fase plegable; Facturas con un costo y un gráfico de potencia, carga manual detrás de un botón y sin «Subir factura».

**Etapa 2, por rol.** Detrás de `VITE_FEATURE_VISTAS_POR_ROL`, apagada por defecto: hoy todos los usuarios de clientes son `operador`, y un gerente perdería Facturas. Apagada, la app se comporta igual para todos.

## 4. Matriz de tests

| Regla                                         | Test                                        |
| --------------------------------------------- | ------------------------------------------- |
| Alarmas visibles en toda la app               | `tests/e2e/uiPorRol.spec.ts`                |
| Densidad, primera medición y etapa 1          | `tests/e2e/uiSimple.spec.ts`                |
| Menú, inicio y permisos por rol               | `tests/unit/vistasPorRol.test.ts`           |
| El técnico no ve importes ni entra a Facturas | `tests/e2e/uiPorRol.spec.ts`                |
| Estado según la edad de la lectura            | `tests/component/uiux/estadoEnVivo.spec.ts` |
| Accesibilidad y desborde con los tres roles   | `tests/e2e/uiPorRol.spec.ts`                |

## 5. Pendientes fuera de este repo

- Rol `admin` en el backend, con su migración y la asignación de qué usuarios son gerentes.
- 403 al `operador` en facturas y costos, también por MCP y por el asistente, e importes fuera de sus respuestas.
- Pantalla de usuarios: falta decidir si cada cliente gestiona los suyos.
