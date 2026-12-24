# Contratos de Integración de API — `app-datamaq` ↔ `datamaq-telemetry`

> **Documento:** `docs/contratos-api.md`  
> **Estado:** Vigente / Fuente Única de la Verdad (SSOT)  
> **Versión del Sistema:** v1.8.0  
> **Fecha:** 2026-09-01  
> **Autor:** DataMaq — Dirección de Ingeniería y Arquitectura

---

## 1. Principios Arquitectónicos Rectores

1. **Thin Client / Presentación Pura:** La SPA (`app-datamaq`) es una capa de renderizado y visualización. No realiza cálculos de dimensionamiento eléctrico pesado, integraciones tarifarias ni lógica de negocio crítica. Todo cálculo electrotécnico se procesa en el backend (`datamaq-telemetry`).
2. **Autenticación Basada en Cookie HttpOnly:** La sesión viaja automáticamente en la cookie `datamaq_token` (SameSite, HttpOnly). La SPA nunca lee ni almacena el token JWT en `localStorage`, solo mantiene `{usuario, expiraEnMs}` en memoria.
3. **Aislamiento de Errores y Degradación Elegante:** Los endpoints de gráficos y analítica se consultan de manera desacoplada con `Promise.allSettled`, permitiendo que el dashboard opere aun si un microservicio secundario experimenta fallos transitorios.

---

## 2. Módulo de Autenticación y Sesión

### 2.1 `POST /api/v1/auth/login`

Inicia sesión emitiendo la cookie `datamaq_token`.

- **Request (`LoginRequestDTO`):**
  ```json
  {
    "usuario": "operador@planta.local",
    "contrasena": "********"
  }
  ```
- **Response `200 OK` (`LoginResponseDTO`):**
  ```json
  {
    "token": "<jwt_string>",
    "expira_en": "2026-08-23T20:00:00Z"
  }
  ```
  _(El backend además adjunta el header `Set-Cookie: datamaq_token=<jwt>; HttpOnly; SameSite=Lax; Max-Age=28800`)._

### 2.2 `POST /api/v1/auth/logout`

Invalida y elimina la cookie `datamaq_token` en el navegador.

### 2.3 `GET /api/v1/auth/me`

Permite a la SPA restaurar la identidad del usuario tras una recarga de página (`F5`).

- **Response `200 OK` (`MeResponseDTO`):**
  ```json
  {
    "usuario": "agustin",
    "rol": "admin"
  }
  ```

### 2.4 `POST /api/v1/auth/2fa/setup|activar|desactivar` — bloqueado para roles efímeros

Los 3 endpoints de 2FA responden `403 Forbidden` con `detail: "2fa_no_disponible_para_invitado"`
cuando la sesión autenticada tiene `rol` en `invitado` **o** `invitado_global` — confirmado por
backend (2026-09-12). El guard existe también del lado servidor (defensa en profundidad), no solo
en la SPA.

---

## 3. Módulo de Telemetría y Analítica de Potencia

### 3.1 `GET /api/v1/telemetria/latest/{device_id}`

Retorna la última medición instantánea, acumulados de energía y el bloque analítico de calidad precalculado.

```json
{
  "device_id": "00000000-0000-4000-8000-0000000000d2",
  "instantanea": {
    "id": 1042,
    "dispositivo_id": "00000000-0000-4000-8000-0000000000d2",
    "registrado_en": "2026-08-23T16:00:00Z",
    "fase_r": {
      "voltage_V": 224.5,
      "current_A": 45.2,
      "net_active_power_W": 9500.0,
      "net_reactive_power_VAR": 1200.0,
      "net_apparent_power_VA": 9600.0,
      "power_factor": 0.98
    },
    "fase_s": {
      "voltage_V": 223.0,
      "current_A": 44.8,
      "net_active_power_W": 9400.0,
      "net_reactive_power_VAR": 1180.0,
      "net_apparent_power_VA": 9500.0,
      "power_factor": 0.98
    },
    "fase_t": {
      "voltage_V": 225.1,
      "current_A": 46.0,
      "net_active_power_W": 9600.0,
      "net_reactive_power_VAR": 1220.0,
      "net_apparent_power_VA": 9700.0,
      "power_factor": 0.98
    },
    "potencia_activa_total_W": 28500.0,
    "potencia_reactiva_total_VAR": 3600.0,
    "potencia_aparente_total_VA": 28800.0,
    "factor_potencia_total": 0.88,
    "desbalance_tension_porcentaje": 0.45
  },
  "energia": {
    "id": 512,
    "dispositivo_id": "00000000-0000-4000-8000-0000000000d2",
    "registrado_en": "2026-08-23T16:00:00Z",
    "active_energy_import_kWh": 125430.5,
    "reactive_energy_import_kVARh": 34120.2
  },
  "analitica": {
    "requiere_compensacion": true,
    "potencia_reactiva_a_compensar_kvar": 40.48,
    "banco_sugerido_kvar": 50.0,
    "penalizacion_estimada_ars": 1098487.8,
    "desbalance_tension_porcentaje": 0.45,
    "desbalance_corriente_porcentaje": 1.48,
    "estado_fp": "PENALIZADO",
    "estado_tension": "NORMAL"
  }
}
```

#### 3.1.1 Semántica de abstención (v1.8.0)

El backend **se abstiene** en vez de emitir un veredicto sobre datos que no midió. La SPA
refleja esa abstención tal cual: muestra `—` u oculta el indicador. **No recalcula nada
localmente** (regla Thin Client, §1.1).

| Campo                                                                                    | Condición                     | Valor       |
| :--------------------------------------------------------------------------------------- | :---------------------------- | :---------- |
| `potencia_reactiva_a_compensar_kvar`, `banco_sugerido_kvar`, `penalizacion_estimada_ars` | Potencia activa < **500 W**   | `null`      |
| `desbalance_corriente_porcentaje`                                                        | Corriente promedio < **5 A**  | `null`      |
| `estado_fp`                                                                              | Sin factor de potencia medido | `SIN_DATOS` |
| `estado_tension`                                                                         | Sin tensión medida            | `SIN_DATOS` |

**Enums vigentes:**

```
EstadoFactorPotencia: OPTIMO | ADVERTENCIA | PENALIZADO | SIN_DATOS
EstadoTension:        NORMAL | SUBTENSION  | SOBRETENSION | SIN_DATOS
```

`SIN_DATOS` se renderiza en estado **neutro** (gris, badge oculto): es ausencia de dato, no un
veredicto. Los schemas Zod de la SPA degradan a `SIN_DATOS` cualquier valor futuro desconocido
(`.catch()` en `src/core/schemas/telemetria.ts`) en vez de tumbar el parseo de toda la lectura.

#### 3.1.2 Potencia aparente: `S = V·I`

El backend calcula la potencia aparente como **`S = V_rms · I_rms`**, no como `hypot(P,Q)`. La
diferencia es la potencia de distorsión, sustancial en cargas conmutadas: para
`V=227.7, I=0.9, P=147, Q=-51`, `hypot(P,Q)` da `S=155.6` (FP 0.94) mientras `V·I` da `S=204.93`
(FP 0.72). Como `V·I ≥ hypot(P,Q)`, en los gráficos históricos **S sube y FP baja**; se ejecutó
un backfill del histórico, así que no debería haber un escalón en la fecha de despliegue.

`net_apparent_power_VA` y `power_factor` **ya no llegan en `null`** en `/latest` ni en
`granularity=raw` (antes la ingesta no los derivaba del formato compacto del firmware).

#### 3.1.3 Timestamps

Todos los campos datetime terminan en **`Z`** (`"2026-09-01T23:20:00Z"`). Antes se emitían sin
offset, y JavaScript los interpretaba como hora local: las lecturas se mostraban con **3 horas
de corrimiento** (el offset de Argentina). La SPA no aplica —ni debe aplicar— ninguna corrección
horaria propia; `new Date(iso)` más `toLocaleString('es-AR')` ya rinde el instante correcto.

> [!WARNING]
> El arreglo se percibe como regresión: las lecturas aparecen «tres horas antes» de lo que la
> gente venía viendo. Lo que se veía antes estaba mal.

### 3.2 `GET /api/v1/telemetria/instantaneous/{device_id}`

Series temporales para el gráfico de potencias (`PowerChart.vue`) y el histograma de consumo.

- **Query Params:**
  - `hours`: ancho de la ventana, `int` 1–720. La SPA usa 1, 8, 24 y 168 (7 días); una ventana
    menor a 1 h se pide como 1 y se poda en el cliente.
  - `limit`: `int` ≤ 5000 en el backend; la SPA pide como máximo 1000 (`LIMIT_TELEMETRIA_MAX`).
  - `hasta` (opcional, desde 2026-09-24): fin de la ventana en ISO 8601 UTC **sin milisegundos**
    (`2026-09-10T08:00:00Z`); la ventana es `[hasta - hours, hasta]`. Sin `hasta`, termina ahora
    (modo en vivo). Ventana entera anterior al corte de retención → lista vacía con `200`.
  - `granularity`: la SPA no lo envía; el backend usa `auto` (60 s hasta 2 h, 300 s hasta 24 h,
    900 s por encima).
- **Headers de respuesta** (expuestos por CORS; axios los entrega en minúsculas):
  - `X-Datos-Desde`: fecha más antigua consultable (corte de retención), ISO 8601 UTC con `Z`.
    Ausente o inválido → la SPA lo trata como "sin corte" y no deshabilita ◀.
  - `X-Potencia-Referencia-W` (desde 2026-09-24): P99 de la potencia activa total de los últimos
    30 días, en W con un decimal (`"8123.5"`). No depende de `hours` ni de `hasta`: fija el techo
    del eje Y para que dos ventanas se puedan comparar. Se omite con menos de 24 horas con datos;
    ausente, no numérico o ≤ 0 → la SPA escala el eje a la ventana como antes.

> [!NOTE]
> El backend responde en orden **descendente** por `registrado_en` (más reciente primero). La SPA
> normaliza a orden cronológico **ascendente** en `listarInstantaneas` y, de forma defensiva, en el
> propio `PowerChart.vue`, para trazar el tiempo de izquierda a derecha.

### 3.3 `GET /api/v1/telemetria/energy/{device_id}`

Series temporales para el gráfico de energía acumulada y consumo por periodo (`EnergyChart.vue`).

- **Query Params:**
  - `limit`: `int (<=1000)`, default `100` (solo aplica a `granularity=raw`).
  - `days`: `int | null` (aplica a `raw` y `day|month`).
  - `granularity`: `raw | day | month` (default `raw`).
  - `timezone`: `str` (IANA, default `America/Argentina/Buenos_Aires`, aplica a `day|month`).

> [!WARNING]
> El backend acota `days` por el corte de retención **sin avisar** y este endpoint no envía
> `X-Datos-Desde`. La SPA deriva el período real contando los períodos con energía
> (`dominio/tituloEnergia.ts`: "7 de 30 días disponibles").

#### Modo crudo (`granularity=raw`)

Retorna `AcumuladoEnergiaDTO[]` en orden descendente (la SPA lo normaliza a ascendente).

#### Modo agregado (`granularity=day|month`)

Retorna `EnergiaAgregadaDTO[]` en orden cronológico ascendente:

```json
[
  { "periodo": "2026-09-01", "energia_activa_neta_kwh": null },
  { "periodo": "2026-09-02", "energia_activa_neta_kwh": 5.0 },
  { "periodo": "2026-09-03", "energia_activa_neta_kwh": 7.0 }
]
```

**Reglas de modo agregado:**

1. `periodo` es una fecha local (`YYYY-MM-DD`). En `month`, es siempre el primer día del mes (`YYYY-MM-01`).
2. `energia_activa_neta_kwh` es el delta neto consumido en el periodo.
3. El primer periodo devuelve `null` (sin lectura de referencia anterior); la SPA no dibuja barra para él.
4. El backend agrupa en zona horaria local (`timezone`).

---

## 4. Módulo de Dispositivos y Metrología

### 4.1 `GET /api/v1/dispositivos`

Retorna el catálogo completo de medidores disponibles para la organización / planta activa.

### 4.2 `PATCH /api/v1/dispositivos/{id}`

Actualiza metadatos operativos y configuración de transformadores de corriente.

- **Request Body:**
  ```json
  {
    "nombre": "Tablero General TGBT-01",
    "ubicacion_tag": "Nave A · Celdas BT",
    "numero_serie": "SN-2026-001",
    "tipo_instalacion": "CONSUMO",
    "fases_con_ti": "S,T"
  }
  ```
- La app manda solo los campos que cambiaron. Un campo declarado en el YAML del backend responde 422.
- `tipo_instalacion` es el uso: `CONSUMO` o `GENERACION_FV`. Con otro valor el backend no evalúa la alarma
  de TI invertido.
- `invertido` y `orden_fases` se aceptan pero **no se guardan** por esta ruta: van por la de calibración.

### 4.2.1 `PATCH /api/v1/dispositivos/{id}/calibracion`

Solo `superadmin`. Guarda y audita la inversión y el orden de fases. Un campo ausente no se escribe.

- **Request Body:** `motivo` es obligatorio (5 caracteres o más).
  ```json
  { "motivo": "TI montado al revés", "invertido": true, "orden_fases": "R-T-S" }
  ```
- **Respuesta:** `orden_fases` viene como texto (`"R-T-S"`), no como lista.

### 4.3 `Dispositivo.area_id` / `Dispositivo.nodo_unifilar_id`

`GET /api/v1/dispositivos` incluye, además del catálogo base, dos campos nullable por dispositivo:

```json
{
  "area_id": "area-casa-principal",
  "nodo_unifilar_id": "nodo-acometida-hogar"
}
```

- `area_id` referencia una entrada de `GET /api/v1/planta/areas` (§8.1).
- `nodo_unifilar_id` referencia **el nodo propio del dispositivo** (no el de su padre) en
  `GET /api/v1/planta/unifilar` (§8.2).
- Ambos son editables solo por backend — no forman parte del body de `PATCH /api/v1/dispositivos/{id}`
  (§4.2).
- Alimentan el selector jerárquico Planta→Área→Alimentador→Dispositivo de la SPA
  (`SelectorJerarquicoDispositivo.vue`). "Alimentador" es el nombre de dominio correcto para el
  nivel de `nodo_unifilar_id` — es un nodo/circuito eléctrico del unifilar, no una "línea de
  producción" ISA-95 (jerarquía distinta, todavía sin modelar en backend).

---

## 5. Módulo de Alertas Electrotécnicas

### 5.1 `GET /api/v1/alertas`

Retorna el listado de alarmas con soporte para filtrado por dispositivo y estado de resolución.

### 5.2 `POST /api/v1/alertas/{id}/resolver`

Marca una alerta activa como resuelta por el operador. El backend también acepta `PATCH`; la app usa `POST`.

- **Request Body:**
  ```json
  {
    "observaciones": "Se calibró el relé de protección y se restableció el suministro."
  }
  ```
- **Response `200 OK`:** Retorna la alerta actualizada con `resuelta_en` y `duracion_segundos`.

---

## 6. Canal de Tiempo Real (WebSocket)

### 6.1 `WS /ws/live`

Canal de streaming para actualización instantánea de magnitudes eléctricas por dispositivo.

El sobre es siempre `{topic, data, received_at}`. El subtópico sale de `topic.split('/')[3]`
(`inst`, `acc`, `energyio`, `status`, `event`); el `device_id` (MAC), de `[2]`.

- **Envoltorio + payload crudo del firmware (formato compacto real, solo fallback):**

  ```json
  {
    "topic": "m/wifi/AABBCCDD0001/inst",
    "data": {
      "f": [
        { "n": "R", "v": 227.7, "i": 0.9, "p": 147.0, "q": -51.0 },
        { "n": "S", "v": 228.1, "i": 0.02, "p": 1.0, "q": 0.0 },
        { "n": "T", "v": 227.4, "i": 0.03, "p": 2.0, "q": 0.0 }
      ]
    },
    "received_at": "2026-09-01T23:20:00Z"
  }
  ```

> [!IMPORTANT]
> **`data` en `inst` es el `LecturaInstantaneaDTO` normalizado** (mismo contrato que
> `GET /api/v1/telemetria/latest/{id} → instantanea`), no el payload MQTT crudo. La SPA lo valida
> directo con `LecturaInstantaneaSchema` (`parsearMensajeInst` en `src/core/services/websocket/`),
> que es la fuente de verdad única del contrato.
>
> El formato compacto del firmware (`f`/`n`/`v`/`i`/`p`/`q` y raíz `root-n`) se conserva
> **solo como fallback** (`normalizarLecturaInstantanea`) para backends anteriores u otros
> productores crudos durante el rollout.

### 6.2 Aviso de asistencia

`{"topic": "asistencia/conversacion", "data": {"conversacion_id": "…", "caso_id": "…"}, "received_at": "…"}`

Avisa que una conversación cambió, sin el texto: la app la busca por REST. Con caso llega a quien ve la
planta; sin caso, solo a su autor. La app no consulta por reloj: busca al recibir el aviso, al recuperar
el enlace y al volver a la pestaña. Toda la app comparte un solo enlace (`websocket/enlace.ts`).

---

## 7. Deuda de contrato abierta

Detectada en la revisión de v1.8.0 y **sin resolver**. Afecta al consumo desde la SPA; se decide
en conjunto con el equipo de `datamaq-telemetry`.

1. **`analitica` viene duplicada** en `/api/v1/telemetria/latest/{id}`: en `instantanea.analitica`
   y en la raíz, con contenido idéntico. Hay que elegir la canónica y deprecar la otra.
   Del lado SPA hay que alinear a la vez: `LatestReadingCard.vue:29` lee **solo** la anidada,
   mientras `DashboardView.vue:28-29` prefiere la de la raíz. Hoy da igual porque coinciden.

2. **~~El WebSocket y REST no hablan el mismo idioma~~ — resuelto en v1.8.1.** El subtópico `inst`
   ahora publica el `LecturaInstantaneaDTO` (mismo contrato que REST) y `parsearMensajeInst` lo
   valida con `LecturaInstantaneaSchema`, conservando `analitica` y los totales canónicos. El
   normalizador legacy queda solo como fallback.

3. **Enums sin validar en otros DTOs**, el mismo defecto que tenía `estado_fp`: `severidad` y
   `tipo_alerta` en `AlertaResponseDTO`, `estado` y `tipo_instalacion` en `DispositivoResponseDTO`,
   `tipo` en `NodoUnifilarDTO`. Todos declarados `str` / `z.string()`. Bloqueante para cerrarlos:
   backend y fixtures **no coinciden hoy** en la caja (`'WARNING'`/`'BAJO_FACTOR_POTENCIA'` contra
   `'alta'`/`'factor_potencia'`); hay que fijar el canon antes de tipar.

4. **`fases_con_ti` es un CSV dentro de un string** (`"R,S,T"`) en vez de una lista tipada.

5. **Un payload monofásico se replica en las tres fases.** Si el mensaje no trae la estructura
   `f:[...]`, la misma fase se copia en R, S y T, produciendo un trifásico perfectamente
   balanceado ficticio (VUR 0, IUR 0, neutro 0): falso negativo sistemático de las alertas de
   desbalance.

---

## 8. Módulo de Topología Unifilar y Áreas

Resuelto en v1.9.0. Alimenta el selector jerárquico Planta→Área→Alimentador→Dispositivo (§4.3); **no**
alimenta el diagrama unifilar interactivo completo, que sigue apagado (`topologiaConfigurada=false`,
ver `AGENTS.md`).

### 8.1 `GET /api/v1/planta/areas` (y `GET /api/v1/plantas/{planta_id}/areas`)

```json
{
  "planta_id": "planta-casa",
  "nombre_planta": "Casa",
  "superficie_total_m2": null,
  "areas": [
    {
      "id": "area-casa-principal",
      "nombre": "Tablero Principal Hogar",
      "superficie_m2": null,
      "coordenadas_layout": {
        "x_porcentaje": 10,
        "y_porcentaje": 10,
        "ancho_porcentaje": 40,
        "alto_porcentaje": 30
      }
    }
  ]
}
```

`superficie_m2` (por área) y `superficie_total_m2` (por planta) son ambos `nullable` — una planta
sin áreas dimensionadas responde `null`, no `0`.

### 8.2 `GET /api/v1/planta/unifilar` (y `GET /api/v1/plantas/{planta_id}/unifilar`)

```json
{
  "planta_id": "planta-casa",
  "nombre_planta": "Casa",
  "nodos": [
    {
      "id": "nodo-acometida-hogar",
      "parent_id": null,
      "nombre": "Medidor Principal Hogar",
      "tipo": "acometida",
      "device_id": "00000000-...",
      "es_virtual": false,
      "orden": 0
    }
  ]
}
```

Lista **plana** de nodos (no anidada) — reconstruir jerarquía recorriendo `parent_id`. Un nodo sin
`device_id` es virtual (`es_virtual: true`): agrega la telemetría de sus hijos, nunca duplica
submedición. `Dispositivo.nodo_unifilar_id` (§4.3) referencia el id de **su propio nodo**, no el
del padre.

Nomenclatura: el campo se llamó `linea_id` originalmente; se renombró a `nodo_unifilar_id` para no
colisionar con "línea de producción" (jerarquía ISA-95 Planta→Área→Línea→Equipo), que es un
concepto de dominio distinto y todavía no existe en el backend.

### 8.3 Telemetría agregada por nodo

```
GET /api/v1/plantas/{planta_id}/unifilar/nodos/{nodo_id}/resumen
GET /api/v1/plantas/{planta_id}/unifilar/nodos/{nodo_id}/resumen/historico
```

Suma la telemetría de los dispositivos aguas abajo de un nodo (real o virtual) sin duplicar
submedición.

`/resumen/historico` recibe `hours` (1–720, default 24), `granularity` (default `5m`; la SPA no lo
envía) y, desde 2026-09-24, `hasta` con la misma semántica que §3.2. Devuelve los mismos headers
que §3.2: `X-Datos-Desde` es el corte **más reciente** entre los medidores frontera (se omite si el
nodo no tiene medidores) y `X-Potencia-Referencia-W` es el P99 de la **serie sumada**, no la suma
de los P99 de cada medidor. **`factor_desplazamiento_total` no es `factor_potencia_total`** — es cos φ
recompuesto de P/Q sumados, sin THD; no usar para "el FP de la planta" ni para penalización
tarifaria (esa sigue siendo por equipo).

### 8.4 `residual_porcentaje` (NILM / Cargas) — escala confirmada 0-100

Backend normalizó la escala de `residual_porcentaje` a 0-100 (antes inconsistente); la mitigación
temporal que ocultaba el valor en la UI de Cargas fue revertida en v1.9.0.

### 8.5 Declaratividad Topológica GitOps (v4 — Saneamiento YAML ↔ MySQL)

- **Fuente de verdad:** La topología unifilar y layout espacial son declarativos (`data/organizaciones.yml`).
- **Edición vía HTTP deshabilitada (`405 Method Not Allowed`):**
  - `PUT /api/v1/plantas/{planta_id}/unifilar` → `405 Method Not Allowed`.
  - `PUT /api/v1/plantas/{planta_id}/layout` → `405 Method Not Allowed`.
- **Categoría Tarifaria (E4):** El nodo de tipo `acometida` en `GET /api/v1/plantas/{planta_id}/unifilar` incluye el atributo opcional `categoria_tarifaria` (ej. `"T3-MT"`, `"T2"`, `"T1-R"`), correspondiente al contrato de suministro.
- **Deprecación de Grupos:** La tabla `device_groups` en MySQL fue removida; las agrupaciones se leen del árbol unifilar y zonas del layout.

## Producción por máquina (#120, telemetry#547)

`GET /api/v1/produccion/maquinas/{maquina_id}/resumen`. Esquema: `src/core/schemas/produccion.ts`.

- `estado`: `OK`, `SIN_DATOS` o `SIN_EQUIPO` (la app no muestra el bloque).
- `unidad`: por máquina; `null` si no se declaró (la app muestra solo el número).
- `total` (último valor del contador del equipo) y `hoy` (derivado del contador total desde la
  medianoche local): `unidades: null` significa sin datos, distinto de `0`.
- `hoy.base_en`: lectura que fija la base (la última anterior a `desde` o, si no hay, la primera del
  día). Si dista más de 15 min de `desde`, la app avisa.
- 404 (incluye backends sin el endpoint): la app no muestra el bloque.

## Asistencia técnica (#321)

Fuente: `specs/asistencia-tecnica-clientes.md` de `datamaq-telemetry`. La app usa estas rutas y no depende de los textos:

| Ruta                                   | Uso en la app                                                                                                                                |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/v1/asistencia/diagnosticos` | «Revisar». No guarda nada                                                                                                                    |
| `POST /api/v1/asistencia/casos`        | «Pedir asistencia». `clave_envio` se conserva al reintentar: 201 y 200 llevan al caso; 409, el pedido anterior ya estaba; 429, `Retry-After` |
| `GET /api/v1/asistencia/casos`         | Lista, hasta 50. El filtro por estado es solo de `superadmin`                                                                                |
| `GET /api/v1/asistencia/casos/{id}`    | Detalle. 404 también si la planta es ajena                                                                                                   |
| `PATCH /api/v1/asistencia/casos/{id}`  | Cambio de estado, solo `superadmin`                                                                                                          |

`motivo`, `estado` y `nivel` se validan como texto: un valor nuevo se muestra con una etiqueta genérica en vez de voltear la pantalla. `nivel: informativo` y los niveles desconocidos se muestran neutros, sin decir si el valor está bien o mal.
