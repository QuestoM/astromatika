#!/usr/bin/env bash
# A throwaway Azure Tables emulator for the account tests.
set -euo pipefail
docker run -d --name academy-tables -p 127.0.0.1:10002:10002 mcr.microsoft.com/azure-storage/azurite:3.35.0 azurite-table --tableHost 0.0.0.0 --skipApiVersionCheck --disableTelemetry
if ! curl --silent --show-error --output /dev/null --retry-all-errors --retry 25 --retry-delay 1 --max-time 3 http://127.0.0.1:10002/; then
  docker logs academy-tables
  exit 1
fi
