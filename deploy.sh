#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"

git pull --ff-only
npm ci --include=dev
npm test
npm run build
npm run migrate
NODE_ENV=production node --env-file=.env -e \
  "require('node:child_process').execFileSync('pm2', ['reload', 'peak-finance', '--update-env'], { stdio: 'inherit' })"
