#!/bin/sh
set -e

echo "Syncing database schema..."
npx prisma db push --accept-data-loss

echo "Running seed..."
node prisma/seed.js

echo "Starting server..."
exec node src/app.js
