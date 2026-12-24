# SPEC: Zoom y Selección por Arrastre Táctil / Mouse en Gráfico de Potencia (`PowerChart.vue`)

**Estado:** terminada

> **Documento:** `specs/done/zoom-arrastre-powerchart.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/PowerChart.vue`
> - `src/shared/charts/useBrushZoom.ts`
> - `tests/component/PowerChart.spec.ts`

---

## 1. Requisitos Funcionales y UX

1. **Selección por Arrastre Táctil y Mouse (Brush Selection):**
   - El usuario puede arrastrar el dedo (en pantallas táctiles / mobile) o el puntero del mouse (en desktop) horizontalmente sobre el área de trazado del gráfico.
   - Umbral de activación: El arrastre se considera selección si $|\Delta X| \ge 12\text{ px}$. Si el desplazamiento es menor, se preserva el comportamiento estándar de tooltip / hover puntual.
   - Mientras se arrastra, se renderiza un rectángulo semitransparente (`<rect>` con selector `data-test="brush-selection-rect"`) que cubre la región comprendida entre $X_{\text{inicio}}$ y $X_{\text{actual}}$ a lo largo de toda la altura del área de dibujo (`PLOT_HEIGHT`).

2. **Reescalado Dinámico del Dominio (Zoom In):**
   - Al soltar el dedo (`touchend`) o el botón del mouse (`mouseup`), si el área seleccionada abarca al menos 2 lecturas o un lapso temporal $\ge 10\text{ segundos}$, se activa el modo zoom.
   - Se establece `rangoZoom = { inicioMs: min(t1, t2), finMs: max(t1, t2) }`.
   - `dominioTemporal` adopta los límites de `rangoZoom`, adaptando de forma inmediata:
     - Las polilíneas de las fases y potencia total.
     - Las marcas del eje X (`marcasX`), formateando con segundos (`HH:mm:ss`) si el rango enfocado es $\le 10\text{ minutos}$, o `HH:mm` para rangos mayores.
     - La escala vertical del eje Y (`valorMaximo` y `nivelesY`), recalculándose sobre el valor máximo de las lecturas dentro del zoom para optimizar la resolución vertical.

3. **Control de Restablecimiento (Reset Zoom):**
   - Cuando el zoom está activo (`rangoZoom !== null`), se renderiza un botón accesible `"Restablecer Zoom"` con selector `data-test="btn-reset-zoom"`.
   - Al pulsar el botón, el gráfico vuelve al rango temporal original seleccionado (`rangoHoras`).
   - Si el usuario cambia el selector de rango temporal inferior (`15m`, `2h`, `24h`, `7d`), el zoom se cancela automáticamente.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/PowerChart.spec.ts`:
   - No muestra el rectángulo de selección ni el botón de reset por defecto.
   - Al simular arrastre táctil (`touchstart`, `touchmove` con $\Delta X \ge 12$), renderiza el `<rect data-test="brush-selection-rect">`.
   - Al completar el arrastre (`touchend`), aplica el zoom, actualiza los puntos SVG y muestra el botón `data-test="btn-reset-zoom"`.
   - Al hacer clic en `data-test="btn-reset-zoom"`, vuelve al dominio original y oculta el botón.
   - Al cambiar el selector de rango horario (ej. botón `2h`), se resetea cualquier zoom activo.
