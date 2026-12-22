#!/bin/sh
set -ex

# Replace the statically built BUILT_NEXT_PUBLIC_WEBAPP_URL with run-time NEXT_PUBLIC_WEBAPP_URL
# NOTE: if these values are the same, this will be skipped.
scripts/replace-placeholder.sh "$BUILT_NEXT_PUBLIC_WEBAPP_URL" "$NEXT_PUBLIC_WEBAPP_URL"

scripts/wait-for-it.sh "${DATABASE_HOST:-database}:${DATABASE_PORT:-5432}" -t 120 -- echo "database is up"
./node_modules/.bin/prisma migrate deploy --schema /calcom/packages/prisma/schema.prisma
./node_modules/.bin/ts-node --transpile-only /calcom/scripts/seed-app-store.ts
yarn workspace @calcom/web start
