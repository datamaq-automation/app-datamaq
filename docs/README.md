# Documentación Técnica y Contratos de Integración — DataMaq

Este directorio centraliza las especificaciones técnicas vigentes y los contratos de API de la SPA **app-datamaq**.

---

## 📚 Documentos Canónicos

1. [**`contratos-api.md`**](./contratos-api.md): **Única Fuente de la Verdad (SSOT)** de todos los contratos y DTOs consumidos por la SPA (Autenticación HttpOnly, Telemetría Latest/Instantánea/Energía, Analítica de Potencia, Dispositivos, Alertas y WebSocket).
2. [**`evaluacion-ingenieril-y-normativas.md`**](./evaluacion-ingenieril-y-normativas.md): Whitepaper electrotécnico sobre el Trinomio de Valor, compensación reactiva ($Q_c$), desbalances VUR/IUR (NEMA/IEC/IRAM) y calculadoras de ROI.
3. [**`guia-estilo-isa-101.md`**](./guia-estilo-isa-101.md): Guía de estilo HMI basada en ANSI/ISA-101.01 para niveles de supervisión, alarmas y affordances no cromáticas.
4. [**`ergonomia-iso-9241.md`**](./ergonomia-iso-9241.md): Criterios ergonómicos y de accesibilidad (ISO 9241 / WCAG 2.1) aplicados a vistas industriales.
5. [**`parametros-url.md`**](./parametros-url.md): Estado de la vista en la URL de la SPA (`?dispositivo=`, `?nodo=`, `?periodo=`, `?conta=`, `?visualizacion=`, modo invitado). Contrato con quien recibe un enlace: no renombrar sin alias.
6. [**`prueba-asistencia-staging.md`**](./prueba-asistencia-staging.md): Guion para probar el asistente contra telemetry y Chatwoot en staging, en escritorio y celular.

---

> [!NOTE]
> El historial de evolución de versiones se encuentra en [`CHANGELOG.md`](../CHANGELOG.md) en la raíz del proyecto.
