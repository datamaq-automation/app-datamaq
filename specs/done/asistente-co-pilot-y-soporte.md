# Spec: Asistente Co-Pilot de Planta y Soporte Operativo en `app-datamaq`

**Estado:** terminada · reemplazada por `specs/asistencia-tecnica-clientes.md`.

> **Reemplazada** el 2026-12-23 por `specs/asistencia-tecnica-clientes.md`: el chat se retiró. Se conserva como historia.

> **Documento:** `specs/done/asistente-co-pilot-y-soporte.md`  
> **Estado al escribirla:** `cerrada` (2026-10-10; adoptado desde repo padre `../specs/asistente-co-pilot-y-soporte.md`)  
> **Fecha:** 2026-10-10  
> **Módulos afectados:**
>
> - `src/app/router/index.ts`
> - `src/App.vue`
> - `src/core/schemas/copilot.ts`
> - `src/core/types/copilot.ts`
> - `src/features/copilot/stores/copilotStore.ts`
> - `src/features/copilot/components/CopilotChat.vue`
> - `tests/unit/router.test.ts`
> - `tests/component/App.spec.ts`
> - `tests/unit/copilotStore.test.ts`
> - `tests/unit/copilotSchemas.test.ts`
> - `tests/component/CopilotChat.spec.ts`

---

## 1. Objetivo y Contexto (adoptado del padre)

**Objetivo:**  
Alinear semánticamente la vista conversacional como el Asistente Co-Pilot oficial de la planta conectado al backend real de telemetría, incorporar el control de privacidad para Groq (D4.5), advertencia de desarrollo (D4), y habilitar un canal de soporte técnico humano vía WhatsApp.

**Alcance:**

1. **Rutas y Navegación (`src/app/router/index.ts` y `src/App.vue`):**
   - Configurar la ruta `/asistente` (`name: 'asistente'`) con metadatos `meta: { requiresAuth: true, layoutInmersivo: true }`.
   - Agregar redirección de compatibilidad: `{ path: '/soporte', redirect: '/asistente' }`.
   - En `App.vue`, renombrar la etiqueta en `enlacesNav` de `'Soporte'` a `'Asistente'`, apuntando a `/asistente`.
   - En `App.vue` (barra lateral y menú móvil), incorporar un botón o enlace permanente: _"Soporte Técnico WhatsApp"_ apuntando a `https://wa.me/541156297160` (con icono de WhatsApp y apertura en pestaña externa).
2. **Contratos y Tipos (`src/core/schemas/copilot.ts` y `src/core/types/copilot.ts`):**
   - Reemplazar los esquemas obsoletos por los DTOs de `PreguntaRequestDTO` y `PreguntaResponseDTO`:
     - `PreguntaAsistenteRequestSchema`: `{ pregunta: string (min 2), conversacion_id?: string | null, usuario_consiente_envio_groq: boolean }`.
     - `PreguntaAsistenteResponseSchema`: `{ respuesta: string, intencion_detectada?: string | null, consentimiento_requerido: boolean, enviado_a_groq: boolean, razon_sin_groq?: string | null }`.
3. **Store y Conexión HTTP (`src/features/copilot/stores/copilotStore.ts`):**
   - Eliminar las respuestas simuladas locales (`cos φ ≥ 0.95`).
   - Agregar estado reactivo `permiteIaRemota` (booleano, por defecto `false`).
   - Conectar `enviarConsulta` mediante `httpClient.post('/api/v1/asistente/preguntar', ...)`.
   - Manejar degradación elegante en caso de error HTTP o falta de conexión.
4. **Componente de Chat (`src/features/copilot/components/CopilotChat.vue`):**
   - Añadir banner superior discreto: _"Asistente en desarrollo · Diagnóstico acotado a tu planta"_.
   - Añadir toggle o switch accesible al pie del formulario: _"Permitir análisis avanzado con IA (Groq)"_ vinculado a `permiteIaRemota`.
   - Si la respuesta indica `consentimiento_requerido: true`, sugerir al usuario activar el toggle para una respuesta detallada.

---

## 2. Dominio & Arquitectura FSD

1. **Capa App (`src/app/router/index.ts` y `src/App.vue`):**
   - Enrutamiento: `/asistente` es la ruta oficial inmersiva de la aplicación (`layoutInmersivo: true`). Se conserva redirección 301/SPA desde `/soporte` hacia `/asistente`.
   - Shell global (`App.vue`): Despliega el enlace de navegación hacia `/asistente` y suministra acceso persistente a WhatsApp oficial (`https://wa.me/541156297160`) tanto en desktop (aside) como en mobile (drawer).
2. **Capa Core (`src/core/schemas/copilot.ts` y `src/core/types/copilot.ts`):**
   - Contratos Zod alineados estrictamente con `datamaq-telemetry` (`PreguntaRequestDTO` y `PreguntaResponseDTO`).
3. **Capa Features (`src/features/copilot/`):**
   - `copilotStore.ts`: Orquesta la comunicación vía `httpClient` consumiendo `/api/v1/asistente/preguntar`, retiene los mensajes del historial, gestiona el flag `permiteIaRemota` y maneja errores de red sin romper la sesión.
   - `CopilotChat.vue`: Renderiza el banner informativo de desarrollo (D4), el switch accesible de consentimiento Groq (D4.5), avisos de consentimiento y el feed conversacional adaptativo.

---

## 3. Casos de Uso & DTOs

### 3.1. Schemas Zod (`src/core/schemas/copilot.ts`)

```typescript
export const PreguntaAsistenteRequestSchema = z.object({
  pregunta: z.string().min(2),
  conversacion_id: z.string().nullable().optional(),
  usuario_consiente_envio_groq: z.boolean(),
})

export const PreguntaAsistenteResponseSchema = z.object({
  respuesta: z.string(),
  intencion_detectada: z.string().nullable().optional(),
  consentimiento_requerido: z.boolean(),
  enviado_a_groq: z.boolean(),
  razon_sin_groq: z.string().nullable().optional(),
})
```

### 3.2. Contrato de Store Pinia (`src/features/copilot/stores/copilotStore.ts`)

- **Estado:**
  - `mensajes: Ref<MensajeCopilot[]>`
  - `permiteIaRemota: Ref<boolean>` (default: `false`)
  - `conversacionId: Ref<string | null>`
  - `ultimoConsentimientoRequerido: Ref<boolean>`
  - `enviando: Ref<boolean>`
- **Acciones:**
  - `enviarConsulta(texto: string): Promise<void>`
  - `limpiarHistorial(): void`
  - `alternarPermisoIaRemota(valor?: boolean): void`

---

## 4. Matriz de Pruebas (RED Suite)

| ID     | Archivo de Prueba                     | Escenario de Verificación                                                                                                    |
| :----- | :------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------- |
| **T1** | `tests/unit/router.test.ts`           | La ruta `/asistente` resuelve con `layoutInmersivo: true` y `/soporte` redirige a `/asistente`.                              |
| **T2** | `tests/component/App.spec.ts`         | `App.vue` renderiza el enlace 'Asistente' en la navegación desktop y móvil (`[data-test="link-movil-asistente"]`).           |
| **T3** | `tests/component/App.spec.ts`         | Renderiza enlace a WhatsApp oficial en sidebar y menú móvil (`https://wa.me/541156297160`, `target="_blank"`).               |
| **T4** | `tests/unit/copilotSchemas.test.ts`   | `PreguntaAsistenteRequestSchema` y `PreguntaAsistenteResponseSchema` validan correctamente payloads válidos e inválidos.     |
| **T5** | `tests/unit/copilotStore.test.ts`     | `enviarConsulta` realiza POST a `/api/v1/asistente/preguntar` con `usuario_consiente_envio_groq` y agrega la respuesta real. |
| **T6** | `tests/unit/copilotStore.test.ts`     | `enviarConsulta` degrada elegantemente ante error HTTP sin lanzar excepciones no controladas.                                |
| **T7** | `tests/component/CopilotChat.spec.ts` | Renderiza el banner superior de asistencia en desarrollo (D4).                                                               |
| **T8** | `tests/component/CopilotChat.spec.ts` | Renderiza switch de consentimiento Groq vinculado a `permiteIaRemota` (D4.5).                                                |
| **T9** | `tests/component/CopilotChat.spec.ts` | Muestra sugerencia/aviso de activación si `consentimiento_requerido` es true.                                                |

---

## 5. Desglose de Commits Atómicos Planificados

1. `test(copilot): definir pruebas RED para asistente, contratos api, whatsapp y privacidad`
2. `feat(router): renombrar ruta soporte a asistente con redireccion de compatibilidad`
3. `feat(nav): actualizar enlace a asistente e integrar soporte oficial por whatsapp en App.vue`
4. `feat(copilot): implementar esquemas Zod de asistente y conectar store con endpoint real`
5. `feat(copilot): banner de desarrollo y switch de consentimiento para Groq en CopilotChat`
6. `docs(copilot): cerrar spec asistente-co-pilot-y-soporte`

---

## 6. Criterios del Gauntlet

- **Lint:** `npm run lint` (0 errores, 0 advertencias).
- **Tipos:** `npm run type-check` (`vue-tsc --noEmit` sin errores).
- **Arquitectura:** `node test_architecture.mjs` (0 violaciones).
- **Tests unitarios y componentes:** `npm run test:unit` (100% pasando).
