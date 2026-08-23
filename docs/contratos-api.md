# Contratos de Integración de API — `app-datamaq` ↔ `datamaq-telemetry`

> **Documento:** `docs/contratos-api.md`  
> **Estado:** Vigente / Fuente Única de la Verdad (SSOT)  
> **Versión del Sistema:** v1.7.0  
> **Fecha:** 2026-08-23  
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

### 3.2 `GET /api/telemetria/instantaneous/{device_id}`

Series temporales para el gráfico de potencias (`PowerChart.vue`).

- **Query Params:** `hours=2|24|168`, `limit=500`.

### 3.3 `GET /api/telemetria/energy/{device_id}`

Series temporales para el gráfico de energía acumulada (`EnergyChart.vue`).

- **Query Params:** `days=7|30|365`, `limit=500`.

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

- **Payload Crudo Ingerido:**
  ```json
  {
    "topic": "datamaq/planta-1/001122334401/inst",
    "payload": {
      "v_r": 224.2,
      "v_s": 223.1,
      "v_t": 225.0,
      "i_r": 45.1,
      "i_s": 44.7,
      "i_t": 46.2,
      "p_w": 28450.0,
      "q_var": 3580.0,
      "pf": 0.98
    }
  }
  ```
