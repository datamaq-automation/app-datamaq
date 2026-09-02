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

### 2.1 `POST /api/auth/login`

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

### 2.2 `POST /api/auth/logout`

Invalida y elimina la cookie `datamaq_token` en el navegador.

### 2.3 `GET /api/auth/me`

Permite a la SPA restaurar la identidad del usuario tras una recarga de página (`F5`).

- **Response `200 OK` (`MeResponseDTO`):**
  ```json
  {
    "usuario": "agustin",
    "rol": "admin"
  }
  ```

---

## 3. Módulo de Telemetría y Analítica de Potencia

### 3.1 `GET /api/telemetria/latest/{device_id}`

Retorna la última medición instantánea, acumulados de energía y el bloque analítico de calidad precalculado.

```json
{
  "device_id": "725dfb4c-2610-4405-878a-d718b4f428a4",
  "instantanea": {
    "id": 1042,
    "dispositivo_id": "725dfb4c-2610-4405-878a-d718b4f428a4",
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
    "dispositivo_id": "725dfb4c-2610-4405-878a-d718b4f428a4",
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

### 3.2 `GET /api/telemetria/instantaneous/{device_id}`

Series temporales para el gráfico de potencias (`PowerChart.vue`).

- **Query Params:** `hours=2|24|168`, `limit=500`.

> [!NOTE]
> El backend responde en orden **descendente** por `registrado_en` (más reciente primero). La SPA
> normaliza a orden cronológico **ascendente** en `listarInstantaneas` y, de forma defensiva, en el
> propio `PowerChart.vue`, para trazar el tiempo de izquierda a derecha.

### 3.3 `GET /api/telemetria/energy/{device_id}`

Series temporales para el gráfico de energía acumulada y consumo por periodo (`EnergyChart.vue`).

- **Query Params:**
  - `limit`: `int (<=1000)`, default `100` (solo aplica a `granularity=raw`).
  - `days`: `int | null` (aplica a `raw` y `day|month`).
  - `granularity`: `raw | day | month` (default `raw`).
  - `timezone`: `str` (IANA, default `America/Argentina/Buenos_Aires`, aplica a `day|month`).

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

### 4.1 `GET /api/dispositivos`

Retorna el catálogo completo de medidores disponibles para la organización / planta activa.

### 4.2 `PATCH /api/dispositivos/{id}`

Actualiza metadatos operativos y configuración de transformadores de corriente.

- **Request Body:**
  ```json
  {
    "nombre": "Tablero General TGBT-01",
    "ubicacion_tag": "Nave A · Celdas BT",
    "numero_serie": "SN-2026-001",
    "tipo_instalacion": "3P4W",
    "fases_con_ti": "S,T"
  }
  ```

---

## 5. Módulo de Alertas Electrotécnicas

### 5.1 `GET /api/alertas`

Retorna el listado de alarmas con soporte para filtrado por dispositivo y estado de resolución.

### 5.2 `PATCH /api/alertas/{id}/resolver`

Marca una alerta activa como resuelta por el operador.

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

- **Envoltorio + payload crudo del firmware (formato compacto real):**

  ```json
  {
    "topic": "m/wifi/AA:BB:CC:DD:EE:FF/inst",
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
> **`data` es el payload MQTT crudo, no un DTO.** Difiere del REST en todo: claves compactas
> (`f`/`n`/`v`/`i`/`p`/`q`) contra el DTO normalizado (`voltage_V`, `net_active_power_W`,
> `analitica`, …). Lo normaliza `src/core/services/websocket.ts`, que es la única razón por la
> que la SPA mantiene dos parsers para el mismo dato.
>
> El canal `inst` **nunca trae potencia aparente, factor de potencia ni analítica**. Los tópicos
> de alertas sí publican el DTO (`AlertaSchema.safeParse`); `inst` debería hacer lo mismo — ver
> §7, punto 2.

---

## 7. Deuda de contrato abierta

Detectada en la revisión de v1.8.0 y **sin resolver**. Afecta al consumo desde la SPA; se decide
en conjunto con el equipo de `datamaq-telemetry`.

1. **`analitica` viene duplicada** en `/api/telemetria/latest/{id}`: en `instantanea.analitica`
   y en la raíz, con contenido idéntico. Hay que elegir la canónica y deprecar la otra.
   Del lado SPA hay que alinear a la vez: `LatestReadingCard.vue:29` lee **solo** la anidada,
   mientras `DashboardView.vue:28-29` prefiere la de la raíz. Hoy da igual porque coinciden.

2. **El WebSocket y REST no hablan el mismo idioma** (ver §6.1). Agravante propio de la SPA:
   `aplicarMensajeEnVivo` (`src/features/telemetria/stores/telemetria.ts`) reconstruye `ultima`
   **descartando `analitica`**. Con el contrato v1.8.0 esto se volvió visible: el REST trae
   FP 0.65 y a los segundos el mensaje en vivo lo apaga a `—`. Es el argumento concreto para
   que `inst` publique el DTO normalizado.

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
