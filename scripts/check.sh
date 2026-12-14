#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node --test scripts/*.test.mjs
node --check observy-api/src/server.js
(
  cd observy-device
  if [ ! -d node_modules ]; then
    echo 'Run npm ci --prefix observy-device --ignore-scripts first' >&2
    exit 1
  fi
  OBSERVY_DEVICE_KEY=offline-test DEVICE_MODE=mock CAMERA_DRIVER=mock TRIGGER_DRIVER=mock \
    node --test tests/*.test.js
)
