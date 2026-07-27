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
    match = re.search(r'(\d+(?:\.\d+)?)\s*(mb|gb)', text, re.IGNORECASE)
    if not match: return 0
    size = float(match.group(1))
    if match.group(2).lower() == "mb": size /= 1024
    return size

def select_best_quality_button(buttons, original_language="", movie_title="", is_4k=False):
    """Parses telegram buttons and scores by resolution."""
    if not buttons: return None
        
    best_button = None
    best_score = 999 
    
    year_match = re.search(r'\((\d{4})\)', movie_title) if movie_title else None
    movie_year = year_match.group(1) if year_match else None
    
    lang_tags = []
    if original_language and original_language != "english":
        lang_tags.append(original_language)
        if original_language == "malayalam": lang_tags.extend([".mal.", " mal ", ".ml.", " ml "])
        elif original_language == "tamil": lang_tags.extend([".tam.", " tam ", ".ta.", " ta "])
        elif original_language == "telugu": lang_tags.extend([".tel.", " tel ", ".te.", " te "])
        elif original_language == "hindi": lang_tags.extend([".hin.", " hin ", ".hi.", " hi "])
    
    for row in buttons:
        for button in row:
            text = button.text.lower()
            if not re.search(r'\d+(\.\d+)?\s*(mb|gb)', text): continue
            
            if MAX_FILE_SIZE_GB > 0 and parse_file_size_gb(text) > MAX_FILE_SIZE_GB:
                continue
            
            if re.search(r's\d{1,3}\s*e\d{1,3}|season\s*\d+|episode\s*\d+|\[s\d{1,3}\]', text):
                continue
            
            score = 999
            if is_4k:
                if "2160" in text or "4k" in text: score = 10
                elif "1080" in text: score = 20
                elif "720" in text: score = 30
                elif "480" in text: score = 40
                else: score = 50
            else:
                if "1080" in text: score = 10
                elif "720" in text: score = 20
                elif "2160" in text or "4k" in text: score = 30
                elif "480" in text: score = 40
                else: score = 50
                
            if movie_year and movie_year in text: score -= 10
            for tag in lang_tags:
                if tag in text:
                    score -= 5
                    break
                    
            if "x265" in text or "hevc" in text: score -= 2
                
            if score < best_score:
                best_score = score
                best_button = button
                
    return best_button

def download_progress_callback(current, total, state):
    if total:
        percent = int((current / total) * 100)
        if percent >= state['last_logged'] + 5:
            logger.info(f"Download Progress: {percent}% ({current/1024/1024/1024:.2f}GB / {total/1024/1024/1024:.2f}GB)")
            state['last_logged'] = percent

async def automate_telegram_download(movie_title, movie_id, original_language="", is_4k=False):
    """Handles the Telegram Bot interaction, channel joining, forwarding, and fallback manual downloads."""
    try:
        async with telegram_download_lock:
            if not client.is_connected():
                await client.connect()

            logger.info(f"🚀 Searching Telegram Bot for: {movie_title}")
            await client.send_message(BOT_USERNAME, movie_title)
            await asyncio.sleep(5)
            
            messages = await client.get_messages(BOT_USERNAME, limit=1)
            if not messages:
                logger.error("Bot did not reply.")
                return
                
            latest_msg = messages[0]
            
            # --- Pagination & Selection ---
            best_button = None
            for page in range(5):
                best_button = select_best_quality_button(latest_msg.buttons, original_language, movie_title, is_4k)
                if best_button: break
                    
                next_btn = get_next_page_button(latest_msg.buttons)
                if next_btn:
                    logger.info(f"No valid movies found on page {page + 1}. Clicking next page...")
                    await next_btn.click()
                    await asyncio.sleep(4) 
                    messages = await client.get_messages(BOT_USERNAME, limit=1)
                    if messages: latest_msg = messages[0]
                else:
                    break
            
            if not best_button:
                logger.error(f"No valid download buttons found for '{movie_title}'.")
                return
                
            logger.info(f"✅ Selected Quality: [{best_button.text}] - Clicking button...")
            await best_button.click()
            
            # --- Wait for Bot Response (File or Force Sub) ---
            file_msg = None
            in_saved_messages = False
            
            for _ in range(4): # Try up to 20 seconds
                await asyncio.sleep(5)
                bot_msgs = await client.get_messages(BOT_USERNAME, limit=3)
                
                # Check if the bot sent the file
                for msg in bot_msgs:
                    # Look for a document media larger than 20MB (to ignore poster thumbnails)
                    if msg.media and hasattr(msg.media, 'document') and getattr(msg.media.document, 'size', 0) > 20 * 1024 * 1024:
                        file_msg = msg
                        break
                
                if file_msg:
                    break
                    
                # If no file, check if the bot wants us to join a channel
                force_sub_handled = False
                for msg in bot_msgs:
                    if msg.buttons:
                        for row in msg.buttons:
                            for btn in row:
                                if hasattr(btn, 'url') and btn.url:
                                    url = btn.url
                                    logger.info(f"Bot requires joining group/channel: {url}")
                                    try:
                                        if 'joinchat/' in url or '+' in url:
                                            hash_val = url.split('/')[-1].replace('+', '')
                                            await client(ImportChatInviteRequest(hash_val))
                                        else:
                                            entity = url.split('/')[-1]
                                            await client(JoinChannelRequest(entity))
                                        logger.info(f"Successfully joined {url}")
                                        force_sub_handled = True
                                    except Exception as e:
                                        logger.error(f"Failed to join {url}: {e}")
                        
                        # Click Verify/Start button after joining
                        if force_sub_handled:
                            for row in msg.buttons:
                                for btn in row:
                                    if not hasattr(btn, 'url'):
                                        logger.info(f"Clicking verification button: {btn.text}")
                                        await btn.click()
                                        break
                            break # Break inner loop to sleep and check messages again
                            
            # --- The Manual Fallback Net ---
            if not file_msg:
                logger.warning(f"Bot did not reply with a file. Engaging Manual Fallback...")
                logger.info(f"⚠️ PLEASE MANUALLY FORWARD THE MOVIE TO 'Saved Messages' NOW! Waiting up to 10 minutes...")
                
                start_time = asyncio.get_event_loop().time()
                timeout = 600 # 10 minutes
                
                # Get the latest message ID in Saved Messages to only process new forwards
                me_history = await client.get_messages('me', limit=1)
