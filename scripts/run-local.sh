#!/usr/bin/env bash
# Starts the full microservice stack locally in dependency order, waiting for
# each tier to become healthy before starting the next.
#
#   config-server -> discovery-server -> business services -> api-gateway
#
# Logs:  /tmp/ecom-logs/<service>.log     PIDs: /tmp/ecom-logs/<service>.pid
# Stop:  scripts/stop-local.sh
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/temurin-21-jdk-amd64}"
export PATH="$JAVA_HOME/bin:$PATH"
# Keep each JVM small so the whole stack fits comfortably in memory.
export JAVA_TOOL_OPTIONS="-Xmx384m"

LOG=/tmp/ecom-logs
mkdir -p "$LOG"

start() {
  local name=$1 jar=$2
  echo ">> starting $name"
  nohup java -jar "$ROOT/$jar" >"$LOG/$name.log" 2>&1 &
  echo $! >"$LOG/$name.pid"
}

wait_health() {
  local name=$1 port=$2 tries=${3:-90}
  for _ in $(seq 1 "$tries"); do
    if curl -sf "http://localhost:$port/actuator/health" 2>/dev/null | grep -q '"status":"UP"'; then
      echo "   $name UP (:$port)"
      return 0
    fi
    sleep 2
  done
  echo "!! $name failed health on :$port"
  tail -40 "$LOG/$name.log"
  return 1
}

start config-server    config-server/target/config-server-0.0.1-SNAPSHOT.jar
wait_health config-server 8888 || exit 1

start discovery-server discovery-server/target/discovery-server-0.0.1-SNAPSHOT.jar
wait_health discovery-server 8761 || exit 1

start user-service         user-service/target/user-service-0.0.1-SNAPSHOT.jar
start product-service      product-service/target/product-service-0.0.1-SNAPSHOT.jar
start inventory-service    inventory-service/target/inventory-service-0.0.1-SNAPSHOT.jar
start cart-service         cart-service/target/cart-service-0.0.1-SNAPSHOT.jar
start order-service        order-service/target/order-service-0.0.1-SNAPSHOT.jar
start notification-service notification-service/target/notification-service-0.0.1-SNAPSHOT.jar
start search-service       search-service/target/search-service-0.0.1-SNAPSHOT.jar

wait_health user-service 8081 || exit 1
wait_health product-service 8082 || exit 1
wait_health inventory-service 8085 || exit 1
wait_health cart-service 8083 || exit 1
wait_health order-service 8084 || exit 1
wait_health notification-service 8086 || exit 1
wait_health search-service 8087 || exit 1

start api-gateway api-gateway/target/api-gateway-0.0.1-SNAPSHOT.jar
wait_health api-gateway 8080 || exit 1

echo "ALL SERVICES UP — gateway on http://localhost:8080, Eureka on http://localhost:8761"
