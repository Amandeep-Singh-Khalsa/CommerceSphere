#!/usr/bin/env bash
# Fetches each running service's OpenAPI spec (springdoc) and saves it as YAML
# under docs/openapi/. Run this while the fleet is up (./scripts/run-local.sh).
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/docs/openapi"
mkdir -p "$OUT"

# name:port pairs
SERVICES=(
  "user-service:8081"
  "product-service:8082"
  "cart-service:8083"
  "order-service:8084"
  "inventory-service:8085"
  "notification-service:8086"
  "search-service:8087"
)

fetch() {
  local name=$1 port=$2 url file
  file="$OUT/$name.yaml"

  for path in /v3/api-docs.yaml /v3/api-docs; do
    url="http://localhost:$port$path"
    if curl -sf -o "$file.tmp" "$url"; then
      # If the endpoint returned JSON (no YAML endpoint), convert.
      if [[ "$path" == "/v3/api-docs" ]]; then
        python3 -c "import sys,json,yaml; \
          yaml.safe_dump(json.load(open('$file.tmp')), open('$file','w'), sort_keys=False)" \
          2>/dev/null && rm -f "$file.tmp"
      else
        mv "$file.tmp" "$file"
      fi
      echo "  ✓ $name -> $file"
      return 0
    fi
  done

  rm -f "$file.tmp"
  echo "  ✗ $name (port $port) — no OpenAPI endpoint reachable"
  return 1
}

echo "Exporting OpenAPI specs to $OUT"
fail=0
for entry in "${SERVICES[@]}"; do
  name=${entry%%:*}
  port=${entry##*:}
  fetch "$name" "$port" || fail=$((fail+1))
done

echo
if [[ $fail -eq 0 ]]; then
  echo "All specs exported."
else
  echo "$fail service(s) had no reachable OpenAPI endpoint — check that they are running."
  exit 1
fi
