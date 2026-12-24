#!/usr/bin/env bash
# Mergea PR a develop de a uno, en el orden dado: scripts/tren-pr.sh <PR> [PR...]
# develop exige que cada PR esté al día, así que por cada uno actualiza la rama, espera el CI,
# verifica `gh pr checks` y recién ahí mergea ese commit exacto. Frena en el primer problema.
# Solo develop: un PR a main lo autoriza el dueño y se rechaza antes de tocar nada.
# Antes de subir ramas apiladas: scripts/tren-pr.sh --revisar <rama> [rama...], en el orden del tren.
# Avisa cuáles van a dar rojo por el tope de 500 líneas porque su base todavía no está en develop.
# TREN_PAUSA: segundos entre consultas (10). TREN_INTENTOS: consultas por espera (90).
set -euo pipefail
PAUSA="${TREN_PAUSA:-10}"
INTENTOS="${TREN_INTENTOS:-90}"
REPO='datamaq-automation/app-datamaq'
# Los dos checks que exige la protección de develop.
REQUERIDOS=('Gauntlet (lint, tipos, formato, arquitectura, cobertura, build)' 'Política de PR (CI-8)')

frenar() {
  echo "tren-pr: $1" >&2
  exit 1
}

# La red de la estación se corta seguido: una consulta fallida se repite antes de frenar.
consultar() {
  local i salida
  for i in 1 2 3; do
    if salida="$(gh "$@" 2>/dev/null)"; then
      printf '%s\n' "$salida"
      return 0
    fi
    sleep "$PAUSA"
  done
  return 1
}

leer() { # deja estado, base, borrador, fusion y sha del PR $1
  local datos
  datos="$(consultar pr view "$1" -R "$REPO" --json state,baseRefName,isDraft,mergeable,headRefOid \
    --jq '[.state,.baseRefName,(.isDraft|tostring),.mergeable,.headRefOid]|@tsv')" ||
    frenar "#$1: no se pudo leer el PR"
  IFS=$'\t' read -r estado base borrador fusion sha <<<"$datos"
}

validar() {
  leer "$1"
  [ "$base" = develop ] || frenar "#$1 apunta a $base; este script solo mergea a develop"
  [ "$estado" = OPEN ] || frenar "#$1 no está abierto ($estado)"
  [ "$borrador" = false ] || frenar "#$1 es un borrador"
  [ "$fusion" != CONFLICTING ] || frenar "#$1 tiene un conflicto con develop"
}

medir_atraso() { # deja en atras cuántos commits de develop le faltan al PR
  atras="$(consultar api "repos/$REPO/compare/develop...$sha" --jq .behind_by)" &&
    [[ "$atras" =~ ^[0-9]+$ ]] || frenar "no se pudo comparar $sha con develop"
}

actualizar() {
  local previo="$sha" i
  echo "#$1 está atrasado: actualizo la rama"
  gh pr update-branch "$1" -R "$REPO" >/dev/null 2>&1 ||
    frenar "#$1: no se pudo actualizar la rama (¿conflicto?)"
  for ((i = 0; i < INTENTOS; i++)); do
    validar "$1"
    [ "$sha" = "$previo" ] || return 0
    sleep "$PAUSA"
  done
  frenar "#$1: GitHub no publicó la rama actualizada a tiempo"
}

esperar_checks() {
  local i lista falta nombre
  for ((i = 0; i < INTENTOS; i++)); do
    # Con checks pendientes gh sale con error pero igual los lista.
    lista="$(gh pr checks "$1" -R "$REPO" --json bucket,name \
      --jq '.[]|[.bucket,.name]|@tsv' 2>/dev/null || true)"
    if grep -qE $'^(fail|cancel)\t' <<<"$lista"; then
      frenar "#$1 tiene checks en rojo: $(grep -E $'^(fail|cancel)\t' <<<"$lista" | cut -f2 | paste -sd,)"
    fi
    falta=0
    for nombre in "${REQUERIDOS[@]}"; do
      grep -qxF "pass"$'\t'"$nombre" <<<"$lista" || falta=1
    done
    if grep -q $'^pending\t' <<<"$lista"; then falta=1; fi
    [ "$falta" = 1 ] || return 0
    sleep "$PAUSA"
  done
  frenar "#$1: los checks no terminaron en verde a tiempo"
}

mergear() {
  local n="$1" vuelta revisado
  for vuelta in 1 2 3 4 5; do
    validar "$n"
    medir_atraso
    if [ "$atras" != 0 ]; then actualizar "$n"; fi
    revisado="$sha"
    esperar_checks "$n"
    # Otro merge o un push pudo entrar durante la espera: ese verde ya no vale.
    validar "$n"
    medir_atraso
    if [ "$sha" != "$revisado" ] || [ "$atras" != 0 ]; then continue; fi
    consultar pr checks "$n" -R "$REPO" >/dev/null || frenar "#$n: gh pr checks no está en verde"
    gh pr merge "$n" -R "$REPO" --merge --match-head-commit "$sha" || true
    # Un corte de red puede ocultar un merge hecho: manda el estado del PR, no la salida de gh.
    leer "$n"
    if [ "$estado" = MERGED ]; then
      echo "#$n mergeado ($sha)"
      return 0
    fi
    sleep "$PAUSA"
  done
  frenar "#$n no se pudo mergear después de 5 vueltas"
}

lineas() { # líneas que cuenta la política de PR entre $1 y $2
  # El módulo va por entorno: como primer argumento creería que lo ejecutan a él.
  MODULO="$(dirname "$(realpath "${BASH_SOURCE[0]}")")/verificar_politica_pr.mjs" node --input-type=module -e '
    const [base, rama] = process.argv.slice(1)
    const { recolectarDesdeGit, esArchivoExcluidoTamanio } = await import(process.env.MODULO)
    const cambios = recolectarDesdeGit(base, rama).cambiosPorArchivo
    console.log(cambios.reduce((t, c) => t + (esArchivoExcluidoTamanio(c.ruta) ? 0 : c.lineas), 0))
  ' "$1" "$2"
}

revisar() {
  local rama previa='' total propias problemas=0
  for rama in "$@"; do
    total="$(lineas origin/develop "$rama")" || frenar "no se pudo comparar $rama con origin/develop"
    propias="$total"
    if [ -n "$previa" ] && git merge-base --is-ancestor "$previa" "$rama"; then
      propias="$(lineas "$previa" "$rama")"
    fi
    if [ "$total" -le 500 ]; then
      echo "$rama: $total líneas, entra"
    elif [ "$propias" -le 500 ]; then
      echo "$rama: $total líneas contra develop, $propias propias. Va a dar rojo por tamaño: abrí su PR cuando $previa esté mergeada"
      problemas=1
    else
      echo "$rama: $propias líneas propias, más de 500. Dividila o justificá el tamaño en el PR"
      problemas=1
    fi
    previa="$rama"
  done
  return "$problemas"
}

if [ "${1:-}" = --revisar ]; then
  shift
  [ $# -gt 0 ] || frenar "uso: scripts/tren-pr.sh --revisar <rama> [rama...]"
  revisar "$@"
  exit
fi
[ $# -gt 0 ] || frenar "uso: scripts/tren-pr.sh <PR> [PR...]"
for n in "$@"; do
  [[ "$n" =~ ^[0-9]+$ ]] || frenar "«$n» no es un número de PR"
done
# Todos primero: un PR a main frena la tanda antes de mergear el primero.
for n in "$@"; do validar "$n"; done
for n in "$@"; do mergear "$n"; done
