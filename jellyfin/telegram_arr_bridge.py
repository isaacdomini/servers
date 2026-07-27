import os
import re
import asyncio
import logging
import requests
from fastapi import FastAPI, Request, BackgroundTasks
from telethon import TelegramClient, events
from telethon.tl.functions.channels import JoinChannelRequest
from telethon.tl.functions.messages import ImportChatInviteRequest
import uvicorn

# --- Configuration ---
DEBUG_MODE = os.environ.get("DEBUG_MODE", "false").lower() == "true"
LOG_LEVEL = logging.DEBUG if DEBUG_MODE else logging.INFO

logging.basicConfig(level=LOG_LEVEL, format='%(asctime)s [%(levelname)s] %(message)s')
logging.getLogger('telethon').setLevel(logging.WARNING) # Silence Telethon network spam
logger = logging.getLogger(__name__)

TG_API_ID = int(os.environ.get("TG_API_ID", 0))
TG_API_HASH = os.environ.get("TG_API_HASH", "")
BOT_USERNAME = os.environ.get("BOT_USERNAME", "")

RADARR_URL = os.environ.get("RADARR_URL", "http://radarr:7878")
RADARR_API_KEY = os.environ.get("RADARR_API_KEY", "")
DOWNLOAD_DIR = os.environ.get("DOWNLOAD_DIR", "/data/downloads/telegram")
CONFIG_DIR = os.environ.get("CONFIG_DIR", ".")
# How long to wait before checking if Radarr failed (default: 600 seconds / 10 minutes)
RADARR_WAIT_TIME = int(os.environ.get("RADARR_WAIT_TIME", 600)) 
# Maximum file size in GB to accept from Telegram bot (0 = no limit)
MAX_FILE_SIZE_GB = float(os.environ.get("MAX_FILE_SIZE_GB", 0))

app = FastAPI()
client = TelegramClient(os.path.join(CONFIG_DIR, 'anon.session'), TG_API_ID, TG_API_HASH)

# Ensures only one Telegram download happens at a time to prevent chat conflicts
telegram_download_lock = asyncio.Lock()

# --- Radarr API Functions ---

def get_radarr_movie(tmdb_id):
    """Finds the internal Radarr Movie ID using the TMDB ID from Jellyseerr."""
    headers = {"X-Api-Key": RADARR_API_KEY}
    url = f"{RADARR_URL}/api/v3/movie?tmdbId={tmdb_id}"
    try:
        r = requests.get(url, headers=headers)
        r.raise_for_status()
        movies = r.json()
        if len(movies) > 0:
            return movies[0]
    except Exception as e:
        logger.error(f"Failed to query Radarr for tmdbId {tmdb_id}: {e}")
    return None

def check_and_clear_radarr_queue(radarr_movie_id):
    """Checks the queue for stalls. If stalled, deletes it and blocklists the release."""
    headers = {"X-Api-Key": RADARR_API_KEY}
    try:
        r = requests.get(f"{RADARR_URL}/api/v3/queue?page=1&pageSize=1000", headers=headers)
        r.raise_for_status()
        all_records = r.json().get("records", [])
        
        movie_records = [item for item in all_records if item.get("movieId") == radarr_movie_id]
        
        if not movie_records:
            return "empty" 
            
        for item in movie_records:
            status = item.get("status", "").lower()
            tracked_state = item.get("trackedDownloadState", "").lower()
            
            if status in ["warning", "error", "delay", "pending"] or tracked_state in ["warning", "error"]:
                queue_id = item.get("id")
                logger.warning(f"Stalled Radarr download detected (Queue ID: {queue_id}, Status: {status}). Removing and blocklisting...")
                
                delete_url = f"{RADARR_URL}/api/v3/queue/{queue_id}?removeFromClient=true&blocklist=true"
                requests.delete(delete_url, headers=headers)
                return "stalled_and_cleared"
                
        return "downloading_fine"
    except Exception as e:
        logger.error(f"Failed to check Radarr queue: {e}")
        return "error_checking"

def trigger_radarr_import(target_path):
    """Tells Radarr to scan the downloaded file folder."""
    headers = {"X-Api-Key": RADARR_API_KEY}
    payload = {
        "name": "DownloadedMoviesScan",
        "path": target_path,
        "importMode": "Auto"
    }
    requests.post(f"{RADARR_URL}/api/v3/command", json=payload, headers=headers)
    logger.info(f"Sent manual import command to Radarr for path: {target_path}")

def get_radarr_quality_profile_name(profile_id):
    """Looks up the quality profile name from Radarr by its ID."""
    headers = {"X-Api-Key": RADARR_API_KEY}
    try:
        r = requests.get(f"{RADARR_URL}/api/v3/qualityprofile", headers=headers)
        r.raise_for_status()
        for profile in r.json():
            if profile.get("id") == profile_id:
                return profile.get("name", "")
    except Exception as e:
        logger.error(f"Failed to fetch Radarr quality profiles: {e}")
    return ""


# --- Telegram Download Functions ---

def get_next_page_button(buttons):
    """Finds the 'Next' button by locating the pagination row or text matching."""
    if not buttons: return None
    
    def normalize(s): return s.replace("\uFE0F", "").replace("\uFE0E", "")
    
    for row in buttons:
        page_index = None
        for i, button in enumerate(row):
            text = button.text.strip() if button.text else ""
            if re.search(r'page\s*\d+\s*/\s*\d+', text, re.IGNORECASE):
                page_index = i
        
        if page_index is not None:
            if page_index + 1 < len(row):
                return row[page_index + 1]
            else:
                return None
    
    next_indicators = ["next", "➡", "▶", "⏭", ">>", ">", "→"]
    prev_indicators = ["prev", "back", "«", "<<", "<", "←", "⬅"]
    
    for row in buttons:
        for button in row:
            raw_text = button.text if button.text else ""
            text = normalize(raw_text.lower())
            if any(ind in text for ind in next_indicators) and not any(ind in text for ind in prev_indicators):
                return button
    
    for row in buttons:
        for button in row:
            data = getattr(button, 'data', None)
            if data:
                data_str = data.decode('utf-8', errors='ignore') if isinstance(data, bytes) else str(data)
                if re.search(r'next|page.*\d+', data_str, re.IGNORECASE):
                    return button
    return None

def parse_file_size_gb(text):
