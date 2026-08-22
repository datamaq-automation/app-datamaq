#!/usr/bin/env bash
# Servidor de desarrollo — app-datamaq
# Uso:
#   ./run.sh          -> Inicia frontend con backend local (lo inicializa si está apagado)
#   ./run.sh local    -> Inicia frontend con backend local (lo inicializa si está apagado)
#   ./run.sh prod     -> Inicia frontend con backend de producción en VPS
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODO="${1:-local}"

case "$MODO" in
  prod|--prod|-p|production)
    PROD_URL="${VITE_PROD_API_URL:-https://api.datamaq.com.ar}"
    echo "==> Modo: PRODUCCIÓN (VPS: $PROD_URL)"
    echo "Verificando disponibilidad de la API de producción..."
    if curl -fsS -m 5 "$PROD_URL/health" >/dev/null 2>&1; then
      echo "✅ Backend de producción activo y saludable en $PROD_URL"
    else
      echo "⚠️ Advertencia: No se pudo conectar a $PROD_URL/health (comprobar conexión de red)" >&2
    fi
    echo "Iniciando frontend con proxy a producción..."
    exec npm run dev:prod
    ;;

  local|--local|-l|dev|development|"")
    BACKEND_DIR="${DATAMAQ_TELEMETRY_DIR:-"$DIR/../datamaq-telemetry"}"
    BACKEND_URL="${BACKEND_URL:-http://localhost:8000}"
    BACKEND_LOG="${BACKEND_LOG:-/tmp/datamaq-telemetry.log}"
    BACKEND_READY_TIMEOUT="${BACKEND_READY_TIMEOUT:-30}"

    echo "==> Modo: LOCAL (Backend: $BACKEND_URL)"

    backend_activo() {
      curl -fsS -m 2 "$BACKEND_URL/health" >/dev/null 2>&1
    }

    if backend_activo; then
      echo "✅ Backend local ya activo en $BACKEND_URL"
    else
      echo "Backend local apagado — inicializando datamaq-telemetry..."
      if [ ! -d "$BACKEND_DIR" ]; then
        echo "Error: no se encontró el backend en $BACKEND_DIR (override: DATAMAQ_TELEMETRY_DIR)" >&2
        exit 1
      fi

      setsid "$BACKEND_DIR/run.sh" >"$BACKEND_LOG" 2>&1 </dev/null &
      echo "PID backend: $! — logs: $BACKEND_LOG"

      for i in $(seq 1 "$BACKEND_READY_TIMEOUT"); do
        if backend_activo; then
          echo "✅ Backend local listo tras ${i}s"
          break
        fi
        sleep 1
      done

      if ! backend_activo; then
        echo "Error: el backend local no respondió en ${BACKEND_READY_TIMEOUT}s — revisar $BACKEND_LOG" >&2
        exit 1
      fi
    fi

    echo "Iniciando frontend con backend local..."
    exec npm run dev
    ;;

  help|--help|-h)
    echo "Uso: ./run.sh [local|prod]"
    echo ""
    echo "Opciones:"
    echo "  local (default)  Inicia frontend contra backend local (lo arranca si está apagado)."
    echo "  prod             Inicia frontend contra backend de producción en la VPS."
    echo "  help             Muestra esta ayuda."
    exit 0
    ;;

  *)
    echo "Modo desconocido: $MODO" >&2
    echo "Uso: ./run.sh [local|prod]" >&2
    exit 1
    ;;
esac
