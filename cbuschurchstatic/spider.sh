#!/bin/bash
# Usage: ./spider.sh <TARGET_URL> <STATIC_URL>

TARGET=$1
STATIC_URL=$2
OUTPUT="/usr/share/nginx/html"

# Sanity Check
if [ -z "$TARGET" ] || [ -z "$STATIC_URL" ]; then
    echo "Error: Missing arguments."
    echo "Usage: spider.sh https://live-site.com https://static-site.com"
    exit 1
fi

echo "1. Mirroring $TARGET..."
wget \
  --mirror \
  --page-requisites \
  --adjust-extension \
  --convert-links \
