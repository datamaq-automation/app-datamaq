# SPEC: Potencia contratada y seguimiento de demanda cuarto-horaria

**Estado:** terminada

> **Documento:** `specs/done/potencia-contratada-y-adquirida.md`
> **Estado al escribirla:** `aprobado` (2026-10-01; bloque adoptado desde el repo padre `specs/done/potencia-contratada-y-adquirida.md`; D1–D5 aprobadas en `decisions/2026-10-01_potencia-contratada-y-adquirida-en-curso.md`)
> **Fecha:** 2026-10-01
> **Módulos:**
>
> - `src/core/schemas/plantaUnifilar.ts`, `src/core/types/plantaUnifilar.ts`
> - `src/features/telemetria/dominio/demandaPotencia.ts`
> - `src/features/telemetria/components/PowerChart.vue`
> - `src/features/telemetria/components/DemandaMensualCard.vue`
> - `src/features/telemetria/components/NodoTelemetriaAgregada.vue`
> - `src/features/telemetria/views/DashboardView.vue`

---

## 1. Objetivo y Contexto (adoptado del padre)

**Objetivo:** Visualizar la potencia contratada como líneas de referencia en `PowerChart` y proveer un indicador visual de control de demanda mensual segregado por franja.

**Alcance:**

- `PowerChart.vue`: recibir props opcionales de umbral (`umbralPuntaW`, `umbralFueraPuntaW`) y renderizar líneas de referencia horizontales discontinuas claramente etiquetadas, sin distorsionar el cálculo del techo del eje Y (`valorMaximo`).
- Tooltip informativo / pedagógico en `PowerChart`: aclarar que la penalización comercial aplica sobre promedios cuarto-horarios (15 min) y no sobre picos instantáneos breves de muestreo.
- Tarjeta de "Demanda Mensual" (`DemandaMensualCard.vue`): desglose visual por franjas Punta (18:00 a 23:00) y Fuera de Punta contrastando:
  - Límite Contratado | Adquirida en Curso (Pico 15-min) | Última Facturada | Excedente detectado y estado de alerta.
- Schemas Zod: actualizar contratos en `src/core/schemas/plantaUnifilar.ts` para parsear la tríada de potencia (`potencia_contratada_*`, `potencia_adquirida_*_en_curso`, `ultima_potencia_adquirida_*`).

**Fuera de alcance:**

- Modificación de algoritmos de escalado vertical existentes (`techoConReferencia`, `redondearMaximoLimpio`).
- Cálculo de bloques 15-min en el frontend (Backend SSOT: el cálculo pesado se realiza en `datamaq-telemetry`).

**Certezas verificadas en este repo (rutas, callers, qué borrar):**

- Gráfico: `src/features/telemetria/components/PowerChart.vue`.
- Schemas Zod: `src/core/schemas/plantaUnifilar.ts`.
- Tipos TypeScript: `src/core/types/plantaUnifilar.ts`.
- Componente de nodo: `src/features/telemetria/components/NodoTelemetriaAgregada.vue`.
- Vista principal: `src/features/telemetria/views/DashboardView.vue`.
- No hay nada que borrar; se agregan props, contratos aditivos y un nuevo componente de visualización.

---

## 2. Dominio & Puertos

### 2.1. Entidades y Modelado de Demanda

- **Tríada de Potencias (kW):**
  - **Potencia Contratada ($P\_{\text{contratada}}$):** Demanda convenida en el contrato de suministro con la distribuidora en kW, desglosada por franja horaria:
    - `potencia_contratada_punta_kw: number | null` (18:00 a 23:00 h).
    - `potencia_contratada_fuera_punta_kw: number | null` (00:00 a 18:00 y 23:00 a 24:00 h).
  - **Potencia Adquirida en Curso ($P\_{\text{adquirida}}$):** Demanda máxima integrada en ventanas móviles de 15 minutos en lo que va del período de facturación actual en kW:
    - `potencia_adquirida_punta_en_curso_kw: number | null`.
    - `potencia_adquirida_fuera_punta_en_curso_kw: number | null`.
  - **Última Potencia Adquirida ($P\_{\text{facturada\_ant}}$):** Demanda máxima registrada en la última factura mensual cerrada en kW:
    - `ultima_potencia_adquirida_punta_kw: number | null`.
    - `ultima_potencia_adquirida_fuera_punta_kw: number | null`.

### 2.2. Reglas de Dominio y Heurísticas UX (`shared` / `dominio`)

- **Función pura de evaluación de demanda:** `evaluarEstadoDemanda(contratadaKw, adquiridaEnCursoKw)`
  - Si falta contratada o adquirida: `{ estado: 'indeterminado', excesoKw: 0, porcentajeUso: null }`.
  - Si `adquiridaEnCursoKw > contratadaKw`: `{ estado: 'exceso', excesoKw: adquiridaEnCursoKw - contratadaKw, porcentajeUso: (adquirida / contratada) * 100 }`.
  - Si `adquiridaEnCursoKw >= contratadaKw * 0.9`: `{ estado: 'advertencia', excesoKw: 0, porcentajeUso: ... }`.
  - Si `adquiridaEnCursoKw < contratadaKw * 0.9`: `{ estado: 'normal', excesoKw: 0, porcentajeUso: ... }`.
- **Independencia del Techo Y (D1):**
  - La potencia contratada expresada en Watts (`umbralPuntaW`, `umbralFueraPuntaW`) se renderiza como línea discontinua de umbral (`threshold`).
  - Regla general: `valorMaximo` no considera estos umbrales en `Math.max(...)`. La escala vertical queda exclusivamente gobernada por las lecturas visibles y el P99 de 30 días (`potenciaReferenciaW`).
  - **Enmienda 2026-10-13 (#32), solo acometida MT:** cuando `DashboardView` pasa `incluirUmbralesEnEscala=true` (nodo acometida MT), el techo sí incluye los umbrales, para que la línea de contratada quede siempre dentro del área del gráfico. En el resto de los nodos (`incluirUmbralesEnEscala=false`) sigue la regla general. El badge "⚡ Límite contratado" no cambia de texto. Decisión de origen: `decisions/2026-10-01_potencia-contratada-y-adquirida-en-curso.md` (D1, enmienda 2026-10-13), en el repo padre.
  - La línea de umbral solo se dibuja si se encuentra dentro del rango vertical visible de la gráfica ($y \ge \text{PADDING\_TOP}$ e $y \le \text{PADDING\_TOP} + \text{PLOT\_HEIGHT}$).
- **Pedagogía Metrológica (Heurística Nielsen 2: Coincidencia sistema y mundo real):**
  - Todo componente que visualice umbrales o excesos debe comunicar explícitamente que las penalizaciones se rigen por la **potencia media en bloques de 15 minutos** y no por arranques o picos transitorios de segundos.

---

## 3. Casos de Uso & DTOs / Schemas

### CU-1: Parseo de la tríada de potencia en `NodoResumenSchema`

- Actualizar `NodoResumenSchema` (`src/core/schemas/plantaUnifilar.ts`) y `NodoUnifilarSchema` con los 6 campos opcionales / nulables en kW.
- Los tipos inferidos `NodoResumen` y `NodoUnifilar` en `src/core/types/plantaUnifilar.ts` reflejan automáticamente la tríada sin romper compatibilidad.

### CU-2: Renderizado de umbrales en `PowerChart.vue`

- Recibir `umbralPuntaW?: number | null` y `umbralFueraPuntaW?: number | null`.
- Calcular coordenadas verticales $y_{\text{punta}} = \text{calcularY}(\text{umbralPuntaW})$ e $y_{\text{fp}} = \text{calcularY}(\text{umbralFueraPuntaW})$.
- Dibujar elementos `<line>` y `<text>` con estilo discontinuo (`stroke-dasharray="6 4"`), colores semánticos distinguibles y etiquetas accesibles (`role="note"` / `aria-label`).
- Incluir un icono/tooltip pedagógico sobre la integración cuarto-horaria.

### CU-3: Tarjeta de Demanda Mensual (`DemandaMensualCard.vue`)

- Componente estructurado en 2 paneles/filas para **Horas Punta** y **Fuera de Punta**.
- Muestra el contraste visual: Contratada vs. Adquirida en Curso (Pico 15 min) vs. Última Facturada.
- Badges semánticos de alerta de exceso (`⚠️ Exceso de demanda`), advertencia (`Cerca del límite`) o normalidad (`Dentro del límite`).
- Presentación resiliente cuando no se dispone de datos de contratación (estado informativo claro).

### CU-4: Integración en Vista de Telemetría

- `NodoTelemetriaAgregada.vue` o `DashboardView.vue`: cuando el nodo seleccionado posea datos de demanda contratada/adquirida, renderiza `DemandaMensualCard` e inyecta los umbrales en `PowerChart`.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Archivo                                      | Caso de prueba                                                                                                               |
| :-- | :------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| T1  | `tests/unit/plantaUnifilarSchema.test.ts`    | `NodoResumenSchema` parsea correctamente un payload con la tríada completa (punta y fuera de punta).                         |
| T2  | `tests/unit/plantaUnifilarSchema.test.ts`    | `NodoResumenSchema` parsea sin error cuando los campos de la tríada son `null` o están ausentes (resiliencia hacia atrás).   |
| T3  | `tests/unit/dominio/demandaPotencia.test.ts` | `evaluarEstadoDemanda` detecta exceso cuando adquirida > contratada y calcula `excesoKw` y porcentaje.                       |
| T4  | `tests/unit/dominio/demandaPotencia.test.ts` | `evaluarEstadoDemanda` clasifica correctamente los estados advertencia (>=90%) y normal (<90%).                              |
| T5  | `tests/component/PowerChart.spec.ts`         | Renderiza líneas de umbral discontinuas para Punta y Fuera de Punta cuando se pasan las props.                               |
| T6  | `tests/component/PowerChart.spec.ts`         | El techo del eje Y (`valorMaximo`) NO aumenta aunque el umbral sea muy superior a las lecturas (no distorsiona escala fija). |
| T7  | `tests/component/PowerChart.spec.ts`         | Renderiza el texto / tooltip pedagógico explicando el promedio cuarto-horario (15 minutos).                                  |
| T8  | `tests/component/DemandaMensualCard.spec.ts` | Muestra columnas o bloques de Punta y Fuera de Punta con Contratada, Adquirida y Última Facturada.                           |
| T9  | `tests/component/DemandaMensualCard.spec.ts` | Muestra badge de exceso en rojo/alerta cuando Adquirida en Curso > Contratada.                                               |
| T10 | `tests/component/DemandaMensualCard.spec.ts` | Renderiza estado vacío / informativo si las potencias contratadas son nulas.                                                 |

---

## 5. Commits Atómicos

1. `docs(specs): formalizar spec de potencia contratada y demanda cuarto-horaria en app-datamaq`
2. `test(schemas): agregar pruebas RED para triada de potencia en NodoResumenSchema y dominio`
3. `feat(schemas): soportar triada de potencia en NodoResumenSchema, tipos y modulo de dominio`
4. `test(telemetria): agregar pruebas RED para umbrales en PowerChart y DemandaMensualCard`
5. `feat(telemetria): implementar umbrales en PowerChart y componente DemandaMensualCard`
6. `feat(dashboard): integrar DemandaMensualCard y umbrales en vista de nodo unifilar`

---

## 6. Criterios del Gauntlet

- **TypeScript:** `npm run type-check` (`vue-tsc --noEmit`) con 0 errores.
- **Lint & Formato:** `npm run lint` y `npm run format:check` con 0 advertencias o errores.
- **Arquitectura:** `npm run test:architecture` superado al 100% (respeto estricto de FSD y capas).
- **Pruebas:** `npm run test:coverage` al 100% de éxito y cobertura global $\ge 85\%$.
- **Compilación:** `npm run build` genera el bundle de producción sin fallos.
- **Cero regresiones:** Ningún test existente es alterado para ocultar fallas.
