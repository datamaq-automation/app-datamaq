#!/usr/bin/env bash
# Publica un build ya compilado: publicar_paquete.sh <origen> <usuario@host:/directorio | /directorio>
# Primero suben los archivos con hash y al final index.html y el service worker: en ningún momento la
# página publicada pide un archivo que todavía no está. No borra los chunks de versiones recientes
# (una pestaña abierta los puede pedir), solo los que nadie publicó en 30 días.
# SSH_OPCIONES: opciones de ssh (puerto, clave, known_hosts).
set -euo pipefail

origen="${1:?falta el directorio de origen}"
destino="${2:?falta el destino}"
ruta="${destino#*:}"

[ -s "$origen/index.html" ] && [ -d "$origen/assets" ] || {
  echo "El paquete no tiene index.html y assets/: $origen" >&2
  exit 1
}
[[ "$ruta" =~ ^/[A-Za-z0-9._/-]+$ && "$ruta" != *..* ]] || {
  echo "Directorio de destino inválido: $ruta" >&2
  exit 1
}

# La fecha pasa a ser la de publicación. Con la del build, volver a un paquete de hace más de 30 días
# haría que la limpieza borrara los archivos recién subidos.
find "$origen" -type f -exec touch {} +

# -c compara por contenido: index.html suele pesar lo mismo de una versión a otra.
export RSYNC_RSH="ssh ${SSH_OPCIONES:-}"
rsync -rltzc --exclude=/index.html --exclude=/sw.js --exclude=/registerSW.js "$origen/" "$destino/"
rsync -rltzc "$origen/" "$destino/"

limpieza="find '$ruta/assets' -type f -mtime +30 -delete"
if [ "$ruta" = "$destino" ]; then
  bash -c "$limpieza"
else
  # shellcheck disable=SC2086
  ssh ${SSH_OPCIONES:-} "${destino%%:*}" "$limpieza"
fi
echo "Publicado en $ruta"
