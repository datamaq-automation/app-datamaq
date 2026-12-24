# Spec: Restricción de acceso en Cybersyn exclusivamente para cooperativas

**Estado:** terminada

> **Estado al escribirla:** propuesta · **Fecha:** 2026-09-27  
> **Ámbito:** Frontend (`app-datamaq`) bajo build Cybersyn (`VITE_MARCA=cybersyn` / `politico`)  
> **Requisito del dueño:** _"El acceso a cybersyn.com.ar debe estar restringido exclusivamente a cooperativas"_

---

## 1. Objetivo y Alcance

**Objetivo:** Garantizar que en el despliegue de Cybersyn (`cybersyn.com.ar`), únicamente las organizaciones con `es_cooperativa === true` puedan acceder a la plataforma. Toda organización comercial debe ser rechazada con un mensaje de orientación que enlace a `https://datamaq.com.ar`.

**Enfoque de UX (Heurísticas de Nielsen):**

- **Prevención de errores (Heurística #5):** La pantalla de login de Cybersyn debe comunicar visiblemente su condición de portal exclusivo para cooperativas y ocultar opciones incompatibles (como el botón _"Entrar como invitado"_, que instancia una demo comercial).
- **Recuperación clara ante errores (Heurística #9):** Si un usuario comercial introduce credenciales válidas en Cybersyn, el sistema no debe arrojar un genérico "Error de autenticación" (que sugeriría contraseña incorrecta), sino explicar: _"Acceso exclusivo para cooperativas y empresas autogestionadas. Podés acceder con tu cuenta comercial en datamaq.com.ar"_.
- **Control y libertad (Heurística #3):** Ofrecer un enlace directo a `https://datamaq.com.ar`.

---

## 2. Dominio y Configuración

### `src/shared/config/marcas.ts`

Incorporar la propiedad booleana `soloCooperativas`:

```ts
export interface ConfiguracionMarca {
  nombreCorto: string
  nombreCompleto: string
  sitioUrl: string
  emailContacto: string
  emailPrivacidad: string
  /** Indica si la marca restringe el acceso exclusivamente a organizaciones cooperativas. */
  soloCooperativas: boolean
}

export const MARCA_COMERCIAL: ConfiguracionMarca = {
  // ...
  soloCooperativas: false,
}

export const MARCA_POLITICO: ConfiguracionMarca = {
  // ...
  soloCooperativas: true,
}
```

---

## 3. Casos de Uso y Flujos

### A. Flujo de Login (`src/features/auth/composables/useLogin.ts`)

1. Al invocar `iniciarSesion` o `verificarCodigo2FA`:
   - Se realiza la autenticación y la posterior hidratación del perfil (`await hidratarPerfil()`).
   - Se evalúa: si `MARCA.soloCooperativas && !auth.esCooperativa`:
     - Se invalida y limpia la sesión (`auth.cerrarSesion()` y `logout()`).
     - Se establece el mensaje de error:  
       `"Acceso exclusivo para cooperativas y empresas autogestionadas. Podés acceder a tu cuenta comercial en datamaq.com.ar."`
     - Se retorna `false` (no se navega a `/`).

### B. Guardián de Navegación (`src/app/router/index.ts`)

1. En `router.beforeEach`:
   - Si `MARCA.soloCooperativas`:
     - Se ignora o bloquea el modo invitado (`esModoInvitado` no inicia sesión de demo comercial).
     - Si `auth.estaAutenticado && !auth.esCooperativa`:
       - Se limpia la sesión (`auth.cerrarSesion()`).
       - Se redirige a `{ name: 'login', query: { bloqueo: 'no_cooperativa' } }`.

### C. Presentación en Login (`LoginForm.vue` y `LoginView.vue`)

- Si `MARCA.soloCooperativas`:
  - Se oculta el botón _"Entrar como invitado"_.
  - Si la URL contiene `?bloqueo=no_cooperativa`, se muestra el mensaje de bloqueo contextual.
  - Se añade un subtítulo o distintivo: _"Portal exclusivo para cooperativas y empresas recuperadas"_.

---

## 4. Matriz de Pruebas (TDD)

| #   | Componente / Flujo | Entrada                                                                                     | Resultado Esperado                                             |
| --- | ------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| T1  | `marcas.ts`        | `resolverMarca('cybersyn')`                                                                 | `soloCooperativas: true`                                       |
| T2  | `marcas.ts`        | `resolverMarca('')` / `undefined`                                                           | `soloCooperativas: false`                                      |
| T3  | `router/index.ts`  | `MARCA.soloCooperativas = true`, usuario autenticado no cooperativa navega a ruta protegida | Redirige a `login` y resetea sesión                            |
| T4  | `useLogin.ts`      | Login exitoso en Cybersyn pero `me.es_cooperativa = false`                                  | Cierra sesión, setea error con link a DataMaq, retorna `false` |
| T5  | `useLogin.ts`      | Login exitoso en Cybersyn con `me.es_cooperativa = true`                                    | Permite navegación a `/` con éxito                             |
| T6  | `LoginForm.vue`    | En Cybersyn (`MARCA.soloCooperativas = true`)                                               | Botón "Entrar como invitado" no se renderiza                   |
