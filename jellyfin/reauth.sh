#!/bin/bash

# Ensure the script stops if any command fails
set -e

# Verify we are in the correct directory
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ Error: Please run this script from the directory containing your docker-compose.yml and .env files."
    exit 1
fi

echo "🛑 Stopping the telegram-bridge container..."
docker compose stop telegram-bridge

# Point directly to the host path you mounted in docker-compose.yml
SESSION_FILE="/mnt/data/jellyfin/telegram/anon.session"

echo "🔍 Checking for existing session file at $SESSION_FILE..."
if [ -f "$SESSION_FILE" ]; then
    read -p "⚠️ Found existing session file. Delete it and re-authenticate? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        # Using sudo here in case the session file is strictly owned by the Docker root user
        sudo rm -f "$SESSION_FILE"
        echo "🗑️ Old session deleted."
    else
        echo "❌ Aborting re-authentication."
        docker compose start telegram-bridge
        exit 1
    fi
else
    echo "ℹ️ No existing session file found. Proceeding with fresh login..."
fi

echo "🔑 Starting interactive Telegram authentication..."
# Docker Compose automatically reads your .env file and passes the API keys to this temporary container!
docker compose run --rm -it telegram-bridge python -c "from telethon.sync import TelegramClient; import os; TelegramClient(os.path.join(os.environ.get('CONFIG_DIR', '/config'), 'anon'), int(os.environ.get('TG_API_ID')), os.environ.get('TG_API_HASH')).start()"

echo "✅ Authentication complete!"
echo "🚀 Bringing the telegram-bridge container back online..."
docker compose up -d telegram-bridge

echo "🎉 All done! You can monitor the bridge with: docker compose logs -f telegram-bridge"
