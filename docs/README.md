# Documentación Técnica y Contratos de Integración — DataMaq

Este directorio centraliza las especificaciones técnicas vigentes, contratos de API y solicitudes de delegación del ecosistema **DataMaq**.

---

## 🗺️ Mapa de Navegación Documental

```mermaid
graph TD
    A[docs/] --> B[1. Contratos de API SSOT]
    A --> C[2. Delegaciones al Backend]
    A --> D[3. Evaluación Ingenieril y Normativas]
    A --> E[4. Checklist de Sincronización — ARCHIVADO]
    A --> F[5. Contrato Saliente]
    A --> G[6. Diagnóstico WebSocket]
    A --> P[11. Parámetros de URL]
    P --> P1[parametros-url.md]
    A --> H[7. Backlog de Backend 2026-09-07]
    A --> I[8. Máquinas / OEE]

    B --> B1[contratos-api.md]
    C --> C1[delegaciones-backend.md]
    D --> D1[evaluacion-ingenieril-y-normativas.md]
    E --> E1[informe-consulta-estado-integracion-backend.md]
    F --> F1[from_frontend_to_backend.md]
    G --> G1[informe-diagnostico-websocket-tiempo-real.md]
    H --> H1[informe-backend-2026-09-07.md]
    I --> I1[informe-frontend-backend-maquinas-oee.md]
    I1 --> J1[informe-frontend-respuesta-fix-aislamiento-maquinas.md]
    J1 --> K1[informe-frontend-cierre-2026-09-10.md — hallazgo abierto: demo invitado]
```

---

## 📚 Documentos Canónicos

1. [**`contratos-api.md`**](./contratos-api.md): **Única Fuente de la Verdad (SSOT)** de todos los contratos y DTOs consumidos por la SPA (Autenticación HttpOnly, Telemetría Latest/Instantánea/Energía, Analítica de Potencia, Dispositivos, Alertas y WebSocket).
2. [**`delegaciones-backend.md`**](./delegaciones-backend.md): Backlog unificado de mejoras y extensiones solicitadas al equipo de `datamaq-telemetry` (Auth D-01..D-05, Metrología 2-TI, Granularidad temporal, Distorsión Armónica THD y Topología unifilar).
3. [**`evaluacion-ingenieril-y-normativas.md`**](./evaluacion-ingenieril-y-normativas.md): Whitepaper electrotécnico sobre el Trinomio de Valor, compensación reactiva ($Q_c$), desbalances VUR/IUR (NEMA/IEC/IRAM) y calculadoras de ROI.
4. [**`informe-consulta-estado-integracion-backend.md`**](./informe-consulta-estado-integracion-backend.md) — **ARCHIVADO:** checklist de cierre de sprint ya resuelto; absorbido por `contratos-api.md` y `from_frontend_to_backend.md`.
5. [**`from_frontend_to_backend.md`**](./from_frontend_to_backend.md): Espejo saliente del SSOT — todo lo que la SPA emite hacia `datamaq-telemetry` (endpoints, query params, cuerpos, WebSocket) y los puntos de coordinación pendientes (canon de enums, verificación visual).
6. [**`informe-diagnostico-websocket-tiempo-real.md`**](./informe-diagnostico-websocket-tiempo-real.md): Diagnóstico de streaming de telemetría en tiempo real, evidencias de consola y checklist de retransmisión MQTT ➔ WebSocket (`/ws/live`).
7. [**`informe-backend-2026-09-07.md`**](./informe-backend-2026-09-07.md): Backlog de requerimientos electrotécnicos delegados a backend (alcance tarifario de reactiva, veredicto sostenido, `analitica` en el WS).
8. [**`informe-frontend-backend-maquinas-oee.md`**](./informe-frontend-backend-maquinas-oee.md): Aviso de integración del CRUD de Máquinas (Calidad/OEE), hallazgo de aislamiento multi-tenant (✅ resuelto) y pedido de contrato futuro para Automate.
9. [**`informe-frontend-respuesta-fix-aislamiento-maquinas.md`**](./informe-frontend-respuesta-fix-aislamiento-maquinas.md): Confirmación de frontend sobre el fix de aislamiento — sin acción pendiente.
10. [**`informe-frontend-cierre-2026-09-10.md`**](./informe-frontend-cierre-2026-09-10.md) — **⚠️ hallazgo abierto:** el fix de aislamiento vació la demo pública de "Acceso invitado"; requiere decisión de producto/backend (asignar `invitado_global`, org demo fija, o ajustar la UI).
11. [**`parametros-url.md`**](./parametros-url.md): Estado de la vista en la URL de la SPA (`?dispositivo=`, `?nodo=`, `?periodo=`, `?conta=`, `?visualizacion=`, modo invitado). Contrato con quien recibe un enlace: no renombrar sin alias.

---

> [!NOTE]
> Todo el historial de incidentes pasados (Error 500, migraciones de base de datos, soporte de 2 transformadores de corriente) y las notas de evolución de versiones se encuentran centralizados en el [`CHANGELOG.md`](../CHANGELOG.md) en la raíz del proyecto.
