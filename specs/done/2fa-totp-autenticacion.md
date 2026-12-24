# SPEC — Autenticación de Dos Factores (2FA / TOTP RFC 6238)

**Estado:** terminada

> **Documento:** `specs/done/2fa-totp-autenticacion.md`  
> **Versión:** `1.0.0`  
> **Estado al escribirla:** Implementado (histórico) — spec original; el contrato vigente vive en docs/contratos-api.md.
> **Fecha:** `2026-09-06`  
> **Autor:** DataMaq — Agustín Bustos (CEO) / Antigravity Architect  
> **Referencia:** `specs/done/auth-sesion-rol.md`, `specs/done/perfil-cuenta.md`, `docs/contratos-api.md`, RFC 6238 (TOTP)

---

## 1. Objetivo y Justificación de Seguridad

> **Nota (2026-09-12, histórico):** el bloqueo de 2FA para roles efímeros, extendido en v1.9.0 de
> `invitado` a también `invitado_global`, no está descrito en este spec original — ver
> `contratos-api.md` §2.4 y `AGENTS.md` para el contrato vigente.

Con la consolidación de la jerarquía de 4 roles (`superadmin`, `admin`, `operador`, `invitado`), el rol **`superadmin`** y los administradores de organizaciones poseen facultades críticas:

- Purga masiva y descarte de telemetría histórica industrial.
- Alta, baja y desvinculación de usuarios y roles.
- Parametrización y control de medidores y esquemas tarifarios.

La autenticación de factor único (usuario y contraseña) expone a la plataforma a riesgos de compromiso por reutilización de claves o phishing.

**Objetivo:** Diseñar e implementar un sistema de **Autenticación de Dos Factores (2FA)** basado en **TOTP (Time-Based One-Time Password - RFC 6238)**:

1. **Estándar abierto:** Compatible con Google Authenticator, Bitwarden, 1Password, Authy y Apple Keychain.
2. **Cero costo:** No requiere proveedores de mensajería SMS ni pasarelas externas.
3. **Mecanismo de respaldo:** Generación de 8 códigos de recuperación alfanuméricos de un solo uso.
4. **Experiencia fluida:** Flujo de login desacoplado en dos pasos (`usuario/pass` → `código 6 dígitos`), con auto-submit al completar el 6to dígito y soporte de códigos de respaldo.

---

## 2. Arquitectura y División de Responsabilidades

```
┌────────────────────────────────────────────────────────┐
│               datamaq-telemetry (Backend)              │
├────────────────────────────────────────────────────────┤
│ • users: totp_secret (AES-GCM), totp_enabled,          │
│          totp_backup_codes (scrypt hashes)             │
│ • POST /api/v1/auth/login → require_2fa + mfa_token    │
│ • POST /api/v1/auth/2fa/verificar → valida y emite JWT │
│ • POST /api/v1/auth/2fa/setup → genera secret + QR SVG │
│ • POST /api/v1/auth/2fa/activar → valida 1er código    │
│ • POST /api/v1/auth/2fa/desactivar → requiere clave    │
└───────────────────────────┬────────────────────────────┘
                            │ REST / JSON (Cookie HttpOnly)
┌───────────────────────────▼────────────────────────────┐
│                  app-datamaq (Frontend)                │
├────────────────────────────────────────────────────────┤
│ • LoginForm.vue: Paso 1 (User/Pass)                    │
│                  Paso 2 (6 dígitos / Backup code)      │
│ • PerfilView.vue: Sección de Seguridad 2FA             │
│ • ModalSetup2FA.vue: QR SVG, Secret y Códigos Respaldo │
│ • authStore.ts: Manejo reactivo de mfaPendiente        │
└────────────────────────────────────────────────────────┘
```

---

## 3. Contratos de Backend (`datamaq-telemetry`)

### 3.1. Esquema de Base de Datos (`users`)

Se agregan columnas a la tabla `users`:

- `totp_secret: String(128) | None`: Clave secreta Base32 cifrada en reposo con AES-256-GCM / Fernet.
- `totp_enabled: Boolean`: `False` por defecto. Solo pasa a `True` tras verificación exitosa del primer código.
- `totp_backup_codes: JSON | None`: Lista de hashes (scrypt) de 8 códigos de respaldo generados en el enrolamiento.

---

### 3.2. Endpoints de Autenticación y 2FA

#### A. `POST /api/v1/auth/login` (Modificado)

- **Caso 2FA Desactivado:** Comportamiento actual. Emite cookie HttpOnly `datamaq_token` y retorna:
  ```json
  {
    "token": "eyJhbGciOi...",
    "expira_en": "2026-09-07T04:30:00Z",
    "require_2fa": false
  }
  ```
- **Caso 2FA Activado:** Credenciales válidas pero NO emite la cookie final de sesión. Retorna:
  ```json
  {
    "token": null,
    "expira_en": "2026-09-06T20:35:00Z",
    "require_2fa": true,
    "mfa_token": "eyJhbGciOi... (JWT temporal con validez de 5 min y claim mfa_pending: true)"
  }
  ```

#### B. `POST /api/v1/auth/2fa/verificar`

Valida el código de 6 dígitos (o código de respaldo) y completa el inicio de sesión.

- **Request:**
  ```json
  {
    "mfa_token": "eyJhbGciOi...",
    "codigo": "482910"
  }
  ```
- **Respuesta Exitosa (200):** Emite cookie HttpOnly `datamaq_token` y retorna:
  ```json
  {
    "token": "eyJhbGciOi...",
    "expira_en": "2026-09-07T04:30:00Z"
  }
  ```
- **Errores:**
  - `400 Bad Request`: `{"detail": "codigo_invalido"}`
  - `401 Unauthorized`: `{"detail": "mfa_token_expirado"}`
  - `429 Too Many Requests`: Protección de fuerza bruta (máximo 5 intentos por ventana de 5 min).

#### C. `POST /api/v1/auth/2fa/setup`

Inicia el enrolamiento (requiere sesión activa con cookie HttpOnly).

- **Respuesta (200):**
  ```json
  {
    "secret": "JBSWY3DPEHPK3PXP",
    "uri": "otpauth://totp/DataMaq:usuario@example.com?secret=JBSWY3DPEHPK3PXP&issuer=DataMaq",
    "qr_svg": "<svg ...>...</svg>",
    "backup_codes": ["A1B2-C3D4", "E5F6-G7H8"]
  }
  ```

#### D. `POST /api/v1/auth/2fa/activar`

Confirma que el usuario escaneó el código y puede generar tokens válidos.

- **Request:**
  ```json
  {
    "secret": "JBSWY3DPEHPK3PXP",
    "codigo": "123456",
    "backup_codes": ["A1B2-C3D4"]
  }
  ```
- **Respuesta (200):** `{"exito": true, "mensaje": "2FA activado exitosamente"}`

#### E. `POST /api/v1/auth/2fa/desactivar`

Desactiva el 2FA exigiendo confirmación de contraseña.

- **Request:**
  ```json
  {
    "contrasena": "SuperPassword123!",
    "codigo": "123456"
  }
  ```
- **Respuesta (200):** `{"exito": true, "mensaje": "2FA desactivado exitosamente"}`

---

## 4. Diseño en Frontend (`app-datamaq`)

### 4.1. Schemas Zod (`core/schemas/auth.ts`)

```ts
export const LoginResponseSchema = z.object({
  token: z.string().nullable().optional(),
  expira_en: z.string().refine((valor) => !Number.isNaN(Date.parse(valor))),
  require_2fa: z.boolean().default(false),
  mfa_token: z.string().nullable().optional(),
})

export const Verificar2FARequestSchema = z.object({
  mfa_token: z.string().min(1),
  codigo: z.string().min(6).max(12),
})

export const TotpSetupResponseSchema = z.object({
  secret: z.string().min(16),
  uri: z.string().url(),
  qr_svg: z.string().min(10),
  backup_codes: z.array(z.string().min(8)),
})
```

### 4.2. Estado Reactivo (`authStore.ts`)

```ts
state: () => ({
  sesion: null as SesionUsuario | null,
  mfaPendiente: null as { mfaToken: string; usuario: string } | null,
}),
getters: {
  requiere2FA: (state) => state.mfaPendiente !== null,
},
actions: {
  setMfaPendiente(usuario: string, mfaToken: string) { ... },
  cancelar2FA() { this.mfaPendiente = null },
  async verificar2FA(codigo: string) { ... }
}
```

### 4.3. Flujo en la Interfaz de Usuario

#### 1. Formulario de Inicio de Sesión (`LoginForm.vue`)

- Si `auth.login()` responde `require_2fa === true`:
  - Transiciona la vista al paso de verificación TOTP (con animación sutil).
  - Presenta un input numérico para 6 dígitos con espaciado amplio y `autofocus`.
  - Al completar el sexto dígito, dispara automáticamente la petición `verificar2FA`.
  - Opción toggle: _"Usar código de respaldo"_ para alternar a entrada alfanumérica de 8 caracteres.
  - Botón _"Volver al inicio de sesión"_ para abortar y reiniciar credenciales.

#### 2. Configuración en Perfil (`PerfilView.vue`)

- Añade tarjeta de **Seguridad de la Cuenta**:
  - Estado del 2FA (Insignia `BaseBadge`: _"Activo"_ en verde o _"Desactivado"_ en neutro).
  - Botón _"Configurar Autenticador"_ si está desactivado.
  - Modal con:
    1. Render del código QR (SVG).
    2. Clave secreta manual en formato `XXXX XXXX XXXX XXXX` con botón de copiado al portapapeles.
    3. Input de 6 dígitos para verificar el primer código antes de persistir la activación.
    4. Descarga o impresión de los 8 códigos de respaldo (con advertencia de guardado seguro).
  - Botón _"Desactivar 2FA"_ si está activo (con modal de confirmación por contraseña).

---

## 5. Matriz de Pruebas (Test Matrix)

| ID   | Capa      | Escenario de Prueba                                                   | Resultado Esperado                                  |
| ---- | --------- | --------------------------------------------------------------------- | --------------------------------------------------- |
| T-01 | Schemas   | `LoginResponseSchema` con `require_2fa: true` y `mfa_token`           | Parseo exitoso                                      |
| T-02 | Schemas   | `Verificar2FARequestSchema` con código de 6 dígitos                   | Valida correctamente                                |
| T-03 | Schemas   | `Verificar2FARequestSchema` con código < 6 caracteres                 | Rechaza con error de longitud                       |
| T-04 | Store     | `login()` con `require_2fa: true`                                     | Asigna `mfaPendiente`, `estaAutenticado` es `false` |
| T-05 | Store     | `verificar2FA()` con código válido                                    | Limpia `mfaPendiente`, autentica y restaura sesión  |
| T-06 | Store     | `cancelar2FA()`                                                       | Limpia `mfaPendiente` y vuelve a estado inicial     |
| T-07 | Component | `LoginForm.vue` transiciona a paso 2FA cuando `require_2fa` es `true` | Muestra input de 6 dígitos                          |
| T-08 | Component | `LoginForm.vue` auto-envía código al ingresar el 6to dígito           | Emite evento submit                                 |
| T-09 | Component | `PerfilView.vue` renderiza estado de 2FA y abre modal de setup        | Muestra QR y códigos de respaldo                    |

---

## 6. Fases de Despliegue

1. **Fase 1 (Backend `datamaq-telemetry`):**
   - Migración Alembic para columnas en `users`.
   - Implementación de casos de uso `SetupTotpUseCase`, `VerificarTotpUseCase` y `DesactivarTotpUseCase` con `pyotp`.
   - Protección contra fuerza bruta con `RateLimiterService`.
   - Tests unitarios y despliegue a VPS.
2. **Fase 2 (Frontend `app-datamaq`):**
   - Actualización de tipos, schemas y `authStore`.
   - Implementación del paso 2FA en `LoginForm.vue`.
   - Implementación de gestión 2FA en `PerfilView.vue` y modal de enrolamiento.
   - Guantelete CI/CD (`pre-push.sh`) y despliegue a producción.
