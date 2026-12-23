#!/usr/bin/env bash
# Comprueba desde afuera que un sitio sirve un paquete: verificar_publicado.sh <url> <paquete> <sha>
# Solo lecturas GET. INTENTOS y ESPERA (segundos) se pueden ajustar por entorno.
set -euo pipefail

url="${1:?falta la url}"
paquete="${2:?falta el paquete}"
sha="${3:?falta el commit}"

principal() { grep -oE 'assets/index-[A-Za-z0-9_-]+\.js' | head -n 1 || true; }

esperado="$(principal < "$paquete/index.html")"
[ -n "$esperado" ] || { echo "El paquete no declara su archivo principal." >&2; exit 1; }

intentos="${INTENTOS:-6}"
for ((i = 1; i <= intentos; i++)); do
  servido="$(curl -fsS --max-time 15 "$url/index.html" 2>/dev/null | principal)"
  if [ "$servido" = "$esperado" ]; then
    codigo="$(curl -fsS --max-time 30 "$url/$esperado" 2>/dev/null || true)"
    # Un 200 con el index.html de la SPA no alcanza: el archivo tiene que traer el commit.
    if grep -qF "version:\"${sha:0:7}" <<< "$codigo"; then
      echo "$url sirve ${sha:0:7} (intento $i)."
      exit 0
    fi
  fi
  echo "Intento $i de $intentos: sirve '${servido:-nada}', se espera '$esperado' con ${sha:0:7}."
  [ "$i" -eq "$intentos" ] || sleep "${ESPERA:-10}"
done
echo "$url no sirve el commit ${sha:0:7}." >&2
exit 1
