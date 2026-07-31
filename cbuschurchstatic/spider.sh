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
  --no-parent \
  --no-host-directories \
  --directory-prefix="$OUTPUT" \
  --user-agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0.0.0" \
  "$TARGET"

echo "2. Stripping WordPress Redirect Triggers..."
find "$OUTPUT" -type f -name "*.html" -exec sed -i '/rel="canonical"/d' {} +
find "$OUTPUT" -type f -name "*.html" -exec sed -i '/rel="shortlink"/d' {} +

echo "3. Replacing Hardcoded URLs ($TARGET -> $STATIC_URL)..."
# Using | as a delimiter in case URLs contain slashes
find "$OUTPUT" -type f -exec sed -i "s|$TARGET|$STATIC_URL|g" {} +

echo "4. Finalizing Nginx Structure..."
find "$OUTPUT" -type f -name "*.html" ! -name "index.html" | while read -r file; do
    dir_path="${file%.html}"
    mkdir -p "$dir_path"
    mv "$file" "$dir_path/index.html"
done

echo "Done!"
