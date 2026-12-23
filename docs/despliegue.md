# Despliegue desde GitHub

El CI guarda el build de cada commit que llega a `develop` o `main`. Desplegar es publicar ese archivo,
sin recompilar. Siempre a mano y con aprobación del dueño; un merge no despliega. Decisión del 2026-12-23:
`decisions/2026-12-23_app-despliegue-desde-botones-de-github.md` (repo padre).

**Estado: sin activar.** Hasta que se carguen las claves y se pruebe en staging, publica DevOps a mano.

- `app-dev` muestra `develop` (`decisions/2026-12-23_app-dev-sirve-develop.md`, repo padre). Se actualiza
  después de `api-dev`: al revés, una pantalla nueva puede pedir rutas que el backend todavía no tiene.
- `DEPLOY_REMOTE_DIR_CYBERSYN` no se carga todavía: Cybersyn quedó en una versión anterior y falta decidir
  si se actualiza junto con DataMaq.
- `production` ya pide revisor, pero falta limitarlo a la rama `main`. Es parte de la activación.

| Entorno    | Workflow            | Rama      | Sitio                                                              |
| ---------- | ------------------- | --------- | ------------------------------------------------------------------ |
| Staging    | `CD Deploy Staging` | `develop` | `app-dev.datamaq.com.ar`                                           |
| Producción | `CD Deploy`         | `main`    | `app.datamaq.com.ar` y, si está configurado, `app.cybersyn.com.ar` |

## Desplegar

1. Actions → el workflow → **Run workflow**, con la rama de la tabla y `commit` vacío.
2. **Review deployments → Approve**.
3. El run queda en verde solo si el sitio sirve ese commit y la API responde.

Antes de escribir, comprueba que el directorio configurado sea el que sirve el sitio.

## Volver atrás

El mismo workflow, con el SHA completo de la versión anterior en `commit`. Sirve para commits de los
últimos 90 días que tengan paquete. Los anteriores a este sistema, como `a880a8f`, no lo tienen: para esos,
DevOps restaura el respaldo a mano.

## Configuración, una sola vez

Hasta completarla, los workflows fallan sin tocar el servidor. Va en Settings → Environments, en
`production` y en `staging`, cada uno con el dueño como revisor y limitado a su rama. No se carga a nivel de
repositorio: así staging no puede tomar los datos de producción.

- Secrets: `DEPLOY_SSH_KEY`, `DEPLOY_SSH_HOST`, `DEPLOY_SSH_PORT`, `DEPLOY_SSH_USER` y
  `DEPLOY_SSH_KNOWN_HOSTS` (la línea del servidor, verificada en la VPS).
- Variables: `DEPLOY_REMOTE_DIR` y, en producción, `DEPLOY_REMOTE_DIR_CYBERSYN`. Sin esta última, Cybersyn no
  se publica y el run lo avisa.
- En la VPS: un usuario por entorno, sin `sudo`, con escritura solo en su directorio, y `rsync` instalado.

`CD Deploy Staging` aparece en Actions cuando el archivo llega a `main`, la rama por defecto. Hasta
entonces, `app-dev` lo publica DevOps a mano.

Las vistas por rol se fijan al compilar y el paquete sale con ellas apagadas. Encenderlas es un cambio en
`ci.yml`, con su propio PR.
