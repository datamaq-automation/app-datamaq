# SPEC: Exportación de Telemetría a Formato CSV (`PowerChart` & `csvExporter`)

**Estado:** terminada

> **Documento:** `specs/done/exportacion-telemetria-csv.md`  
> **Estado al escribirla:** `aprobado`  
> **Decisión Asociada:** `decisions/2026-11-08_politica-acceso-datos-exportacion-web-sin-api-terceros.md` (repo padre)  
> **Módulos:**
>
> - `src/shared/utils/csvExporter.ts`
> - `src/features/telemetria/components/PowerChart.vue`
> - `src/features/telemetria/views/DashboardView.vue`
> - `tests/unit/csvExporter.test.ts`
> - `tests/component/PowerChart.spec.ts`

---

## 1. Contexto y Justificación

DataMaq no expone APIs a terceros (Opción C aprobada, 2026-11-08). Las necesidades de integración y análisis externo de los clientes industriales (auditorías energéticas, contabilidad, gestión de mantenimiento) se satisfacen permitiendo la exportación directa de datos desde la interfaz web.

El formato estándar en Argentina e Hispanoamérica para planillas de cálculo (Microsoft Excel / LibreOffice Calc) requiere:

1. Prefijo **BOM UTF-8** (`\uFEFF`) para que Excel abra el archivo con la codificación de caracteres correcta en Windows y macOS.
2. Separador de columnas: **punto y coma (`;`)**.
3. Separador decimal en valores numéricos: **coma (`,`)**.

---

## 2. Requisitos Técnicos y Funcionales

### 2.1. Utilidad de Exportación CSV (`src/shared/utils/csvExporter.ts`)

- **Capa arquitectónica:** `shared/utils` (Layer 0, sin dependencias de `core`, `features` ni `app`).
- **Encabezados obligatorios:**
  `Fecha y Hora;Potencia Activa Total (kW);Potencia Reactiva Total (kVAr);Factor de Potencia;Tension Promedio (V);Corriente Promedio (A)`
- **Contratos de conversión de magnitudes:**
  - `Fecha y Hora`: Formato legible `YYYY-MM-DD HH:mm:ss` (hora local de la marca temporal).
  - `Potencia Activa Total (kW)`: Conversión de vatios a kilovatios (`W / 1000`), 2 decimales con coma (ej. `45,20`).
  - `Potencia Reactiva Total (kVAr)`: Conversión de VAR a kVAr (`VAR / 1000`), 2 decimales con coma.
  - `Factor de Potencia`: Valor adimensional (`0` a `1`), 2 decimales con coma (ej. `0,95`).
  - `Tension Promedio (V)`: Promedio aritmético de las fases disponibles (`fase_r.voltage_V`, `fase_s.voltage_V`, `fase_t.voltage_V`), 1 o 2 decimales con coma.
  - `Corriente Promedio (A)`: Promedio aritmético de corrientes disponibles (`fase_r.current_A`, `fase_s.current_A`, `fase_t.current_A`), 2 decimales con coma.
  - Valores ausentes o nulos: Se emiten como celda vacía `""` sin romper la alineación de columnas.
- **Escape CSV:** Cadenas de texto con comillas dobles, punto y coma o saltos de línea se encierran entre comillas dobles (`"` escapadas como `""`).
- **Generación de Nombre de Archivo:**
  `telemetria_<nodo_o_dispositivo>_<YYYYMMDD_HHmm>.csv`
  - Sanitización de identificador: reemplazo de caracteres especiales, espacios y barras por guiones bajos.
  - Fallback: si el identificador es nulo o vacío, utiliza `general`.
- **Funciones Públicas:**
  - `generarCsvTelemetria(lecturas: LecturaCsvEntrada[]): string` (Pura, libre de DOM).
  - `generarNombreArchivoCsv(identificador?: string | null, fecha?: Date): string` (Pura).
  - `descargarCsv(contenido: string, nombreArchivo: string): void` (Manejo de Blob y descarga DOM).
  - `exportarTelemetriaCsv(lecturas: LecturaCsvEntrada[], opciones?: { identificador?: string | null; fecha?: Date }): boolean` (Orquestador).

### 2.2. Integración en `PowerChart.vue`

- **Prop:**
  - `identificador?: string | null` (opcional, default `null`).
- **Ubicación UI:**
  - En la barra de controles inferior o superior de `PowerChart.vue`, junto a los selectores de rango o en la toolbar de acciones.
- **Comportamiento del Botón:**
  - Botón accesible con etiqueta visible `"Exportar CSV"` y glifo/icono SVG de descarga.
  - Selector de prueba: `data-test="btn-exportar-csv"`.
  - Atributo `aria-label="Exportar telemetría a archivo CSV"`.
  - Estado: habilitado si `tieneDatos` es verdadero y `lecturasVisibles.length > 0`. Deshabilitado (`disabled`, opacidad reducida) si no hay datos.
  - Al hacer clic: ejecuta la exportación tomando `lecturasVisibles` y disparando la descarga mediante `exportarTelemetriaCsv`.

### 2.3. Cableado en `DashboardView.vue`

- En el montaje de `PowerChart` tanto para dispositivo como para nodo unifilar, proveer `identificador` con el ID o nombre del dispositivo/nodo seleccionado.

---

## 3. Matriz de Pruebas (TDD)

### Suite 1: Pruebas Unitarias (`tests/unit/csvExporter.test.ts`)

1. Genera el contenido con el prefijo BOM `\uFEFF`.
2. Incluye la cabecera exacta separada por `;`.
3. Convierte magnitudes a kW y kVAr con coma decimal.
4. Calcula el promedio de tensión y corriente ignorando fases nulas o inválidas.
5. Emite celdas vacías ante valores `null` o `undefined`.
6. Escapa correctamente caracteres especiales en celdas de texto.
7. Genera el nombre del archivo sanitizado con marca temporal `YYYYMMDD_HHmm`.
8. `exportarTelemetriaCsv` retorna `false` y no descarga si la lista está vacía.
9. Dispara la descarga simulada en el navegador creando el elemento ancla temporal.

### Suite 2: Pruebas de Componente (`tests/component/PowerChart.spec.ts`)

1. Renderiza el botón `btn-exportar-csv`.
2. El botón está deshabilitado (`disabled`) cuando la lista de lecturas está vacía.
3. El botón está habilitado cuando existen lecturas en la ventana activa.
4. Al hacer clic sobre el botón habilitado, se invoca la exportación con las lecturas visibles.
