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
                elif "720" in text:
                    score = 20
                elif "2160" in text or "4k" in text:
                    score = 30
                elif "480" in text:
                    score = 40
                else:
                    score = 50
                
            # Apply year match bonus (-10 to score) to heavily prioritize the correct movie
            if movie_year and movie_year in text:
                score -= 10
                logger.debug(f"Applied year match bonus '{movie_year}' to button: {text}")
                
            # Apply language bonus (-5 to score) so a 1080p Malayalam beats a generic 1080p
            for tag in lang_tags:
                if tag in text:
                    score -= 5
                    logger.debug(f"Applied language bonus '{tag}' to button: {text}")
                    break
                    
            # Apply HEVC/x265 bonus (-2 to score) to prefer highly compressed files within the same resolution/language
            if "x265" in text or "hevc" in text:
                score -= 2
                logger.debug(f"Applied x265/HEVC bonus to button: {text}")
                
            if score < best_score:
                best_score = score
                best_button = button
                
    return best_button

def download_progress_callback(current, total, state):
    """Logs download progress every 5% to avoid log spam."""
    if total:
        percent = int((current / total) * 100)
        # state is a dictionary tracking the last logged percentage
        if percent >= state['last_logged'] + 5:
            logger.info(f"Download Progress: {percent}% ({current/1024/1024/1024:.2f}GB / {total/1024/1024/1024:.2f}GB)")
            state['last_logged'] = percent

async def automate_telegram_download(movie_title, movie_id, original_language="", is_4k=False):
    """Handles the actual Telegram Bot interaction and downloading sequentially."""
    try:
        # The Lock guarantees only ONE movie can talk to the bot at a time
        async with telegram_download_lock:
            if not client.is_connected():
                await client.connect()

            logger.info(f"🚀 Searching Telegram Bot for: {movie_title}")
            
            # Send search request to the bot
            await client.send_message(BOT_USERNAME, movie_title)
            
            # Wait a few seconds for the bot to reply
            await asyncio.sleep(5)
            
            # Grab the bot's latest reply
            messages = await client.get_messages(BOT_USERNAME, limit=1)
            if not messages:
                logger.error("Bot did not reply.")
                return
                
            latest_msg = messages[0]
            
            # Pagination Loop: Search up to 5 pages deep for a valid movie
            best_button = None
            for page in range(5):
                best_button = select_best_quality_button(latest_msg.buttons, original_language, movie_title, is_4k)
                
                if best_button:
                    break # We found a valid movie! Stop digging.
                    
                # If no valid movie, look for the 'Next' button
                next_btn = get_next_page_button(latest_msg.buttons)
                if next_btn:
                    logger.info(f"No valid movies found on page {page + 1}. Clicking next page...")
                    await next_btn.click()
                    await asyncio.sleep(4) # Wait for bot to update the message with page 2
                    
                    # Fetch the updated message
                    messages = await client.get_messages(BOT_USERNAME, limit=1)
                    if messages:
                        latest_msg = messages[0]
                else:
                    break # No next button exists, stop searching
            
            if not best_button:
                logger.error(f"No valid download buttons found for '{movie_title}' after checking all available pages.")
                return
                
            logger.info(f"✅ Selected Quality: [{best_button.text}] - Clicking button...")
            await best_button.click()
            
            # Wait for the bot to send the actual file after clicking
            await asyncio.sleep(5)
            file_messages = await client.get_messages(BOT_USERNAME, limit=1)
            file_msg = file_messages[0]
            
            if file_msg.media:
                # Sanitize the title so Linux doesn't complain about invalid folder characters
                safe_title = re.sub(r'[\\/*?:"<>|]', "", movie_title).strip()
                movie_download_dir = os.path.join(DOWNLOAD_DIR, safe_title)

                logger.info(f"📥 File received from bot. Starting download to {movie_download_dir}...")
                
                # Ensure movie-specific download directory exists with open permissions
                os.makedirs(movie_download_dir, exist_ok=True)
                try:
                    os.chmod(movie_download_dir, 0o777)
                    logger.debug(f"Applied 777 permissions to directory {movie_download_dir}")
                except Exception as e:
                    logger.warning(f"Could not change directory permissions for {movie_download_dir}: {e}")
                
                # State dictionary to pass by reference into the callback for 10% increments
                progress_state = {'last_logged': 0}
                
                # Start the massive file download
                file_path = await client.download_media(
                    file_msg.media, 
                    file=movie_download_dir, 
                    progress_callback=lambda c, t: download_progress_callback(c, t, progress_state)
                )
                
                logger.info(f"🎉 Download complete! Saved to: {file_path}")
                
                # FIX: Strip strict root permissions so Radarr can actually move/delete the file
                try:
                    os.chmod(file_path, 0o777)
                except Exception as e:
                    logger.warning(f"Could not change file permissions for {file_path}: {e}")
                    
                trigger_radarr_import(movie_download_dir)
            else:
                logger.error("The bot did not reply with a media file after clicking.")

    except asyncio.CancelledError:
        logger.info(f"🛑 Telegram download for '{movie_title}' was successfully cancelled by the Radarr progress check.")
        raise  # Re-raise to ensure the task cleans up properly
    except Exception as e:
        logger.error(f"Telegram automation failed: {e}")

# --- Core Logic & Webhook ---

async def monitor_and_fallback(movie_title, tmdb_id, is_4k=False):
    """Starts Telegram download immediately, but cancels it if Radarr succeeds."""
    
    # Wait for Radarr to actually add the movie (race condition with Jellyseerr webhook)
    movie = None
    for attempt in range(15): # Try for up to 30 seconds
        movie = get_radarr_movie(tmdb_id)
        if movie:
            break
        logger.debug(f"Waiting for Radarr to register TMDB:{tmdb_id} (Attempt {attempt+1}/15)...")
        await asyncio.sleep(2)

    if not movie:
        logger.error(f"Movie TMDB:{tmdb_id} not found in Radarr database after 30 seconds. Aborting.")
        return
        
    radarr_movie_id = movie["id"]
    
    # Extract Original Language to help button scoring
    original_language = movie.get("originalLanguage", {}).get("name", "").lower()
    
    # Detect 4K from Radarr's quality profile (Jellyseerr webhook doesn't include this)
    if not is_4k:
        profile_id = movie.get("qualityProfileId")
        if profile_id:
            profile_name = get_radarr_quality_profile_name(profile_id)
            four_k_keywords = ["4k", "uhd", "ultra-hd", "ultra hd", "2160"]
            if any(kw in profile_name.lower() for kw in four_k_keywords):
                is_4k = True
                logger.info(f"🎯 Detected 4K request from Radarr quality profile: '{profile_name}'")
    
    logger.info(f"🚀 Queueing Telegram download for '{movie_title}' (Lang: {original_language.title()}, 4K: {is_4k}) while simultaneously monitoring Radarr...")
    
    # Fire off the Telegram download immediately as a concurrent task
    telegram_task = asyncio.create_task(automate_telegram_download(movie_title, radarr_movie_id, original_language, is_4k))
    
    logger.info(f"⏳ Waiting {RADARR_WAIT_TIME // 60} minutes before assessing Radarr's progress...")
    
    # Let both downloads (Radarr and Telegram) race for the wait time
    await asyncio.sleep(RADARR_WAIT_TIME)
    
    # If Telegram already finished before the timer, we can exit the monitor early
    if telegram_task.done():
        logger.info(f"⚡ Telegram download for '{movie_title}' finished before Radarr assessment.")
        return

    # Refresh Radarr status
    movie = get_radarr_movie(tmdb_id)
    
    # If Radarr finished downloading it successfully during the wait time
    if movie and movie.get("hasFile"):
        logger.info(f"✅ Radarr successfully downloaded '{movie_title}'. Cancelling the queued/in-progress Telegram download.")
        telegram_task.cancel()
        return
        
    # Check what is happening in the queue
    queue_status = check_and_clear_radarr_queue(radarr_movie_id)
    
    if queue_status == "downloading_fine":
        logger.info(f"📈 Radarr is actively downloading '{movie_title}' without errors. Cancelling the queued/in-progress Telegram download.")
        telegram_task.cancel()
        return
        
    # If queue is empty or stalled
    logger.warning(f"⚠️ Radarr failed to securely download '{movie_title}' (Reason: {queue_status}). Allowing Telegram download to continue to completion.")
    
    # Wait for the telegram task to naturally finish
    try:
        await telegram_task
    except asyncio.CancelledError:
        pass


@app.post("/webhook/seerr")
async def seerr_webhook(request: Request, background_tasks: BackgroundTasks):
    payload = await request.json()
    
    if DEBUG_MODE:
        logger.debug(f"Raw Webhook Payload: {payload}")
        
    event = payload.get("event", "UNKNOWN")
    notification_type = payload.get("notification_type", "UNKNOWN")
    
    if event in ["REVIEWS_APPROVED", "MEDIA_APPROVED", "REQUEST_APPROVED"] or notification_type in ["REQUEST_APPROVED", "MEDIA_APPROVED", "MEDIA_AUTO_APPROVED"]:
        
        media = payload.get("media", {})
        tmdb_id = media.get("tmdbId")
        movie_title = payload.get("subject")
        
        # Detect if this is a 4K request from Jellyseerr
        # Method 1: status4k (only works with a separate 4K Radarr instance)
        status_4k = media.get("status4k", "UNKNOWN")
        is_4k = status_4k not in ["UNKNOWN", None, ""]
        
        # Method 2: Check the quality profile name in the 'extra' array or 'request' object
        # Jellyseerr sends quality profile info here when using a single Radarr with Ultra-HD profile
        if not is_4k:
            four_k_keywords = ["4k", "uhd", "ultra-hd", "ultra hd", "2160"]
            
            # Check 'extra' array (e.g., [{"name": "Quality Profile", "value": "Ultra-HD"}])
            extra = payload.get("extra", [])
            for item in extra:
                name = (item.get("name") or "").lower()
                value = (item.get("value") or "").lower()
                if "quality" in name or "profile" in name:
                    logger.debug(f"Found quality profile in extra: '{item.get('value')}'")
                    if any(kw in value for kw in four_k_keywords):
                        is_4k = True
                        break
            
            # Check 'request' object for profileName or qualityProfileId hints
            if not is_4k:
                request_obj = payload.get("request", {})
                profile_name = (request_obj.get("profileName") or request_obj.get("qualityProfileName") or "").lower()
                if profile_name:
                    logger.debug(f"Found quality profile in request: '{profile_name}'")
                    if any(kw in profile_name for kw in four_k_keywords):
                        is_4k = True
        
        if movie_title and tmdb_id:
            logger.info(f"🎬 Webhook accepted for '{movie_title}' (4K: {is_4k}). Starting concurrent download race...")
            # Hand this off to a background task so Jellyseerr gets an instant 200 OK
            background_tasks.add_task(monitor_and_fallback, movie_title, tmdb_id, is_4k)
            return {"status": "monitoring", "movie": movie_title}
            
    return {"status": "ignored"}

# --- Startup ---

@app.on_event("startup")
async def startup_event():
    logger.info("Initializing Telegram Client...")
    await client.connect()
    if not await client.is_user_authorized():
        logger.warning("Telegram Session not authorized! Please run interactively first.")
    else:
        logger.info("✅ Telegram Userbot Connected and Ready!")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=5000)
