#!/bin/bash
set -e

echo "🚀 Deploy CV Generator"

# Carica variabili ambiente (se le usi)
if [ -f .env ]; then
  echo "Loading environment variables from .env..."
  export $(grep -v '^#' .env | xargs)
fi

echo "📦 Pulling latest image..."
docker pull ghcr.io/falconandrea/craftcv.online:main

echo "📁 Ensuring data directory exists and has permissions..."
mkdir -p data
# The container runs as uid/gid 1001 (see Dockerfile); give it the folder and
# keep it non-writable for everyone else.
chown -R 1001:1001 data
chmod 755 data

echo "🔁 Restarting containers..."
docker compose up -d --force-recreate

echo "✅ Deploy completed successfully!"
