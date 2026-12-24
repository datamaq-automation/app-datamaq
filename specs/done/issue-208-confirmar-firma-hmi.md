# Spec: confirmar firmas NILM inferidas desde la HMI (#208)

**Estado:** terminada

> **Issue:** `datamaq-automation/datamaq#208` (lado `datamaq-telemetry`: PR #281, `a52abecd`)
> **Sección 1 (Objetivo y Contexto):** la escribe el padre en su spec de la iniciativa.

## Repo: app-datamaq

**Traspasada a hija:** sí · **Bloque cerrado:** sí

### 1. Objetivo y Contexto

_Pendiente: el padre completa esta sección en su spec. Ver `datamaq-automation/datamaq#208`._

### 2. Dominio & Puertos

Backend consumido (`datamaq-telemetry`, `develop`, verificado por GitHub y por el código de `cargas_router.py`):

- `GET /api/v1/cargas` (sin `device_id`): devuelve las cargas de la organización del token → `list[CargaResponseDTO]`. Es la única fuente de las firmas inferidas (`firma.origen === 'INFERIDA'`). No existe `GET /api/v1/disponibilidad/maquinas/inferidas`: el commit `523a900f` lo quitó.
- `POST /api/v1/cargas/{carga_id}/firma/confirmar`: body opcional `{ potencia_nominal_kw?, tolerancia_kw? }` (kW, > 0 o null, sin campos extra). Respuestas:
  - `200` `CargaResponseDTO`: la firma pasa de `INFERIDA` a `CONFIRMADA`. También `200` si ya era `CONFIRMADA` (idempotente).
  - `403`: rol distinto de `superadmin` u `operador`.
  - `404`: carga inexistente o de otra organización.
  - `409`: la carga no tiene firma, o es `CHAPA` o `CAMPANA`.
  - `422`: body inválido, o la dispersión supera a la potencia tras el ajuste.
- `CargaResponseDTO.firma` (`FirmaCargaDTO`): `potencia_w`, `dispersion_w`, `origen`, `muestras`. Es lo que muestra el modal. La API **no** entrega una «confianza» por máquina: la app no la muestra.
- `OrigenFirma` del backend: `CHAPA | CAMPANA | INFERIDA | CONFIRMADA`. Antes la app no aceptaba `CONFIRMADA` y descartaba esas cargas del catálogo.

Puertos de la app: `src/core/services/cargasService.ts` (`listarCargasInferidas`, `confirmarFirmaCarga`) y `src/core/schemas/cargas.ts` (`ConfirmarFirmaRequestSchema`, `OrigenFirmaSchema`). Errores HTTP: `ApiError.status` (`src/core/http/client.ts`).

### 3. Casos de Uso & DTOs

**CU-1. Listar firmas pendientes.** `listarCargasInferidas()` llama a `listarCargas()` sin `device_id` y filtra `firma?.origen === 'INFERIDA'`. Las `CONFIRMADA` salen de la lista.

**CU-2. Confirmar una firma y dar de alta la máquina.** `maquinas.confirmarMaquinaInferida(cargaId, { nombre, umbral_marcha_w?, ajuste? })`. Orden:

1. `confirmarFirmaCarga(cargaId, ajuste)`. Si falla, no se crea nada.
2. Crear la máquina con `crearMaquina({ nombre, dispositivo_id: carga.dispositivo_id })`.
3. Si hay `umbral_marcha_w`, `actualizarMaquina(maquina.id, { umbral_marcha_w })`.

Si el paso 2 o 3 falla, la firma ya está confirmada y no se revierte. El store lanza `ErrorMaquinaNoCreada`: la página cierra el modal y muestra el aviso para dar de alta la máquina a mano.

**CU-3. Errores.** `mensajeErrorConfirmacionFirma(error)` traduce 403, 404, 409 y 422 a mensajes en español. Cualquier otro error muestra su mensaje o uno genérico. El modal conserva lo que escribió el operador y muestra el error con `role="alert"`.

**CU-4. Calibrar la firma (opcional).** En el modal, potencia nominal y tolerancia en kW. Vacío significa sin ajuste. La validación del cliente replica la regla del backend: la tolerancia efectiva no puede superar a la potencia efectiva.

**CU-5. Control de rol.** Solo `authStore.puedeEscribir` (`superadmin` u `operador`) ve el botón «Revisar y Confirmar» y puede enviar el modal. Para el resto hay un texto explicativo. El modal recibe `puedeEscribir` con valor por defecto `false`.

**Esquemas nuevos o cambiados:**

- `ConfirmarFirmaRequestSchema`: objeto estricto, `potencia_nominal_kw` y `tolerancia_kw` con `z.number().positive().nullable().optional()`.
- `OrigenFirmaSchema`: agrega `CONFIRMADA`.
- `ETIQUETA_ORIGEN_FIRMA`: agrega la etiqueta de `CONFIRMADA`.

**Retirado:** `MaquinaInferidaSchema`, `OrigenMaquinaSchema`, `maquinasService.listarMaquinasInferidas` y los tipos `MaquinaInferida` y `OrigenMaquina`.

### 4. Matriz de Pruebas

Todas con mocks (`vi.mock` de `httpClient`, de los servicios o del store). La validación E2E contra el backend real queda diferida.

| Caso                                                                                                                | Archivo de prueba                                                                |
| ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Esquema del body: vacío, valores válidos, kW ≤ 0, campo desconocido                                                 | `tests/unit/confirmarFirmaCarga.test.ts`                                         |
| `CONFIRMADA` parsea en `CargaSchema` y tiene etiqueta                                                               | `tests/unit/confirmarFirmaCarga.test.ts`, `tests/unit/cargasOrigenFirma.test.ts` |
| Ruta y body exactos, codificación del id, respuesta inválida, error propagado                                       | `tests/unit/confirmarFirmaCarga.test.ts`                                         |
| `listarCargasInferidas` pide sin `device_id` y filtra `INFERIDA`                                                    | `tests/unit/confirmarFirmaCarga.test.ts`                                         |
| Orden firma → máquina → umbral, sin umbral no hay PATCH                                                             | `tests/unit/maquinas.store.test.ts`                                              |
| Ajuste enviado a la firma                                                                                           | `tests/unit/maquinas.store.test.ts`                                              |
| 409 no crea máquina y deja la carga pendiente                                                                       | `tests/unit/maquinas.store.test.ts`                                              |
| 200 idempotente sigue con la máquina                                                                                | `tests/unit/maquinas.store.test.ts`                                              |
| Firma confirmada y máquina fallida → `ErrorMaquinaNoCreada`, carga fuera de pendientes                              | `tests/unit/maquinas.store.test.ts`                                              |
| Mensajes para 403, 404, 409, 422 y genérico                                                                         | `tests/unit/errorConfirmacionFirma.test.ts`                                      |
| Modal: métricas, umbral sugerido, ajuste en kW, validaciones, error de servidor sin perder datos, cierre            | `tests/component/ModalConfirmarMaquinaInferida.spec.ts`                          |
| Modal sin rol de escritura: sin botón y sin emitir                                                                  | `tests/component/ModalConfirmarMaquinaInferida.spec.ts`                          |
| Página: sección y potencia de la firma, confirmación completa, 409 deja el modal abierto, aviso si la máquina falla | `tests/component/MaquinasPage.spec.ts`                                           |
| Página sin rol de escritura: sin botón, con texto explicativo                                                       | `tests/component/MaquinasPage.spec.ts`                                           |

### 5. Desglose de Commits Atómicos

1. `bd18a1e` `feat(cargas): confirmar firma inferida y listar inferidas desde cargas (#208)`: esquemas, tipos y servicio, con tests. Aditivo: no quita nada todavía.
2. `f1c4aef` `feat(maquinas): confirmar la firma inferida y dar de alta la máquina (#208)`: store, página y modal; retira el endpoint viejo y su esquema, con tests.
3. `98790bb` `feat(maquinas): solo operador o superadmin confirma firmas inferidas (#208)`: control de rol en página y modal, con tests.
4. Este commit: la spec.

Cada commit compila (`vue-tsc`) y pasa sus tests.

**Hueco que motivó el cambio de fuente:** el endpoint de listado que usaba la app ya no existía en el backend. Se reportó al padre antes de cablear el modal. La decisión del padre fue listar desde `GET /api/v1/cargas`.
