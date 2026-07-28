import os
import re
import asyncio
import logging
import requests
from fastapi import FastAPI, Request, BackgroundTasks
from telethon import TelegramClient, events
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
        # Fetch up to 1000 items from the queue to ensure we get everything
        r = requests.get(f"{RADARR_URL}/api/v3/queue?page=1&pageSize=1000", headers=headers)
        r.raise_for_status()
        all_records = r.json().get("records", [])
        
        # Strictly filter the queue for ONLY the movie we care about
        movie_records = [item for item in all_records if item.get("movieId") == radarr_movie_id]
        
        if not movie_records:
            return "empty" # Radarr couldn't find a release on your indexers
            
        for item in movie_records:
            status = item.get("status", "").lower()
            tracked_state = item.get("trackedDownloadState", "").lower()
            
            # Identify if the torrent is dead/stalled (Added 'pending' for disconnected clients)
            if status in ["warning", "error", "delay", "pending"] or tracked_state in ["warning", "error"]:
                queue_id = item.get("id")
                logger.warning(f"Stalled Radarr download detected (Queue ID: {queue_id}, Status: {status}). Removing and blocklisting...")
                
                # Delete from Queue, remove from qBittorrent, and blocklist so Radarr doesn't try it again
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
    """Finds the 'Next' button by locating the pagination row (contains 'Page X/Y') 
    and picking the button to the RIGHT of the page counter. Falls back to text/data matching."""
    if not buttons:
        return None
    
    def normalize(s):
        return s.replace("\uFE0F", "").replace("\uFE0E", "")
    
    # --- Strategy 1: Positional (most reliable) ---
    # Find the row that contains a "Page X/Y" button, then grab the button after it
    for row in buttons:
        page_index = None
        for i, button in enumerate(row):
            text = button.text.strip() if button.text else ""
            logger.debug(f"[Pagination] Row button [{i}]: text='{text}', data='{getattr(button, 'data', None)}'")
            if re.search(r'page\s*\d+\s*/\s*\d+', text, re.IGNORECASE):
                page_index = i
        
        if page_index is not None:
            # The "Next" button should be to the RIGHT of "Page X/Y"
            if page_index + 1 < len(row):
                btn = row[page_index + 1]
                logger.info(f"[Pagination] Found 'Next' button by position (right of page counter): text='{btn.text}'")
                return btn
            else:
                # We're on the last page (no button to the right)
                logger.info("[Pagination] Page counter found but no button to the right — likely last page.")
                return None
    
    # --- Strategy 2: Text/emoji matching (fallback) ---
    next_indicators = ["next", "➡", "▶", "⏭", ">>", ">", "→"]
    prev_indicators = ["prev", "back", "«", "<<", "<", "←", "⬅"]
    
    for row in buttons:
        for button in row:
            raw_text = button.text if button.text else ""
            text = normalize(raw_text.lower())
            
            is_next = any(ind in text for ind in next_indicators)
            is_prev = any(ind in text for ind in prev_indicators)
            
            if is_next and not is_prev:
                logger.info(f"[Pagination] Found 'Next' button by text match: '{raw_text}'")
                return button
    
    # --- Strategy 3: Check button callback data ---
    for row in buttons:
        for button in row:
            data = getattr(button, 'data', None)
            if data:
                data_str = data.decode('utf-8', errors='ignore') if isinstance(data, bytes) else str(data)
                if re.search(r'next|page.*\d+', data_str, re.IGNORECASE):
                    logger.info(f"[Pagination] Found 'Next' button by callback data: '{data_str}'")
                    return button
    
    logger.debug("[Pagination] No 'Next' button found on this page.")
    return None

def parse_file_size_gb(text):
    """Extracts the file size from button text and returns it in GB. Returns 0 if not found."""
    match = re.search(r'(\d+(?:\.\d+)?)\s*(mb|gb)', text, re.IGNORECASE)
    if not match:
        return 0
    size = float(match.group(1))
    unit = match.group(2).lower()
    if unit == "mb":
        size /= 1024
    return size

def select_best_quality_button(buttons, original_language="", movie_title="", is_4k=False):
    """Parses telegram buttons and scores by resolution. When is_4k=True, prioritizes 2160p -> 1080p -> 720p.
    Otherwise prioritizes 1080p -> 720p -> 2160p. Gives bonus to original language, exact year, and HEVC/x265.
    Skips files exceeding MAX_FILE_SIZE_GB."""
    if not buttons:
        return None
        
    best_button = None
    best_score = 999 # Lower is better
    
    # Extract the release year from the movie title if present (e.g., "Lucifer (2019)" -> "2019")
    year_match = re.search(r'\((\d{4})\)', movie_title) if movie_title else None
    movie_year = year_match.group(1) if year_match else None
    
    # Build language tags to search for (add spaces/dots to avoid matching partial words)
    lang_tags = []
    if original_language and original_language != "english":
        lang_tags.append(original_language)
        if original_language == "malayalam":
            lang_tags.extend([".mal.", " mal ", ".ml.", " ml "])
        elif original_language == "tamil":
            lang_tags.extend([".tam.", " tam ", ".ta.", " ta "])
        elif original_language == "telugu":
            lang_tags.extend([".tel.", " tel ", ".te.", " te "])
        elif original_language == "hindi":
            lang_tags.extend([".hin.", " hin ", ".hi.", " hi "])
    
    for row in buttons:
        for button in row:
            text = button.text.lower()
            
            # MUST BE A MEDIA FILE: Discard any buttons that don't have a file size (MB or GB)
            if not re.search(r'\d+(\.\d+)?\s*(mb|gb)', text):
                continue
            
            # MAX FILE SIZE FILTER: Skip files that exceed the configured limit
            if MAX_FILE_SIZE_GB > 0:
                file_size = parse_file_size_gb(text)
                if file_size > MAX_FILE_SIZE_GB:
                    logger.debug(f"Skipping oversized file ({file_size:.2f}GB > {MAX_FILE_SIZE_GB}GB): {button.text}")
                    continue
            
            # STRICT FILTER: Discard any TV Show episodes/seasons (Radarr only wants movies)
            # Catches: "S04E09", "s04 e09", "season 4", "episode 9", "[S5]", "[S05]"
            if re.search(r's\d{1,3}\s*e\d{1,3}|season\s*\d+|episode\s*\d+|\[s\d{1,3}\]', text):
                logger.debug(f"Skipping TV show result: {button.text}")
                continue
            
            score = 999
            
            # Base score based on resolution — order depends on whether 4K was requested
            if is_4k:
                # 4K requested: 2160p -> 1080p -> 720p -> 480p -> unknown
                if "2160" in text or "4k" in text:
                    score = 10
                elif "1080" in text:
                    score = 20
                elif "720" in text:
                    score = 30
                elif "480" in text:
                    score = 40
                else:
                    score = 50
            else:
                # Standard request: 1080p -> 720p -> 2160p -> 480p -> unknown
                if "1080" in text:
                    score = 10
