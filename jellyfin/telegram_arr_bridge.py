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
# How long to wait for a manual selection in Telegram before auto-selecting (default: 120 seconds / 2 minutes, 0 = disabled)
MANUAL_SELECTION_WAIT = int(os.environ.get("MANUAL_SELECTION_WAIT", 120))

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
            if not re.search(r'\d+(\.\d+)?\s*(mb|gb)|1080|720|2160|4k|480|download|get|file|link', text): continue
            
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

async def notify(text):
    """Posts a status update to Saved Messages. Never lets a notification failure break the download flow."""
    try:
        await client.send_message('me', f"🤖 Telegram Bridge\n{text}")
    except Exception as e:
        logger.warning(f"Failed to send status update to Saved Messages: {e}")

def find_new_bot_file(msgs, after_msg_id):
    """Returns the first bot message newer than after_msg_id that carries a real file (>20MB, to ignore poster thumbnails)."""
    for msg in msgs:
        if msg.id > after_msg_id and msg.media and hasattr(msg.media, 'document') and getattr(msg.media.document, 'size', 0) > 20 * 1024 * 1024:
            return msg
    return None

async def wait_for_manual_selection(list_msg_id, movie_title):
    """Gives the user MANUAL_SELECTION_WAIT seconds to pick an option in Telegram themselves.
    Returns the file message the bot sent if a manual selection was made, otherwise None."""
    if MANUAL_SELECTION_WAIT <= 0:
        return None

    logger.info(f"⏳ Waiting up to {MANUAL_SELECTION_WAIT}s for a manual selection in Telegram before auto-selecting...")
    await notify(f"⏳ '{movie_title}': bot replied with options. Waiting {MANUAL_SELECTION_WAIT // 60}m {MANUAL_SELECTION_WAIT % 60}s for you to pick one manually before auto-selecting.")
    loop = asyncio.get_event_loop()
    deadline = loop.time() + MANUAL_SELECTION_WAIT
    while True:
        remaining = deadline - loop.time()
        if remaining <= 0:
            break
        await asyncio.sleep(min(5, remaining))
        try:
            bot_msgs = await client.get_messages(BOT_USERNAME, limit=5)
        except Exception as e:
            logger.warning(f"Failed to check for manual selection: {e}")
            continue
        file_msg = find_new_bot_file(bot_msgs, list_msg_id)
        if file_msg:
            logger.info("🙋 Manual selection detected - the bot sent a file. Using it instead of auto-selecting.")
            await notify(f"🙋 '{movie_title}': manual selection detected. Using your file.")
            return file_msg

    logger.info("⌛ No manual selection made. Continuing with automatic selection...")
    await notify(f"⌛ '{movie_title}': no manual selection made. Auto-selecting now.")
    return None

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
            await notify(f"🔎 '{movie_title}': searching the bot.")
            await client.send_message(BOT_USERNAME, movie_title)
            await asyncio.sleep(5)
            
            messages = await client.get_messages(BOT_USERNAME, limit=1)
            if not messages:
                logger.error("Bot did not reply.")
                await notify(f"❌ '{movie_title}': the bot did not reply.")
                return
                
            latest_msg = messages[0]

            # --- Manual Selection Window ---
            file_msg = await wait_for_manual_selection(latest_msg.id, movie_title)
            in_saved_messages = False

            if not file_msg:
                # Refresh the list in case it was paged/edited during the wait
                refreshed = await client.get_messages(BOT_USERNAME, limit=1)
                if refreshed and refreshed[0].buttons:
                    latest_msg = refreshed[0]
            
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
                    logger.warning(f"No valid download buttons found for '{movie_title}'. Checking for direct file attachments or engaging manual fallback...")
                else:
                    logger.info(f"✅ Selected Quality: [{best_button.text}] - Clicking button...")
                    await notify(f"✅ '{movie_title}': auto-selected [{best_button.text}].")
                    await best_button.click()

            
                # --- Wait for Bot Response (File or Force Sub) ---
            
                for _ in range(4): # Try up to 20 seconds
                    await asyncio.sleep(5)
                    bot_msgs = await client.get_messages(BOT_USERNAME, limit=5)
                
                    # Check if the bot sent the file (only messages newer than the list, so files from earlier requests are ignored)
                    file_msg = find_new_bot_file(bot_msgs, latest_msg.id)
                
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
                await notify(f"⚠️ '{movie_title}': the bot did not send a file. Forward the movie to Saved Messages within 10 minutes and I'll take it from there.")
                
                start_time = asyncio.get_event_loop().time()
                timeout = 600 # 10 minutes
                
                # Get the latest message ID in Saved Messages to only process new forwards
                me_history = await client.get_messages('me', limit=1)
                last_msg_id = me_history[0].id if me_history else 0
                
                while asyncio.get_event_loop().time() - start_time < timeout:
                    me_msgs = await client.get_messages('me', limit=5)
                    for msg in me_msgs:
                        if msg.id > last_msg_id and msg.media and hasattr(msg.media, 'document'):
                            # Accept any large file (>50MB) forwarded during this waiting period
                            if getattr(msg.document, 'size', 0) > 50 * 1024 * 1024:
                                logger.info("🚨 Found newly forwarded large file in Saved Messages! Taking over download.")
                                file_msg = msg
                                in_saved_messages = True
                                break
                    if file_msg:
                        break
                    await asyncio.sleep(10)
            
            if not file_msg:
                logger.error(f"Manual fallback timed out. No file found for '{movie_title}'.")
                await notify(f"❌ '{movie_title}': manual fallback timed out. No file found.")
                return

            # --- Forwarding & Downloading ---
            safe_title = re.sub(r'[\\/*?:"<>|]', "", movie_title).strip()
            movie_download_dir = os.path.join(DOWNLOAD_DIR, safe_title)
            
            os.makedirs(movie_download_dir, exist_ok=True)
            try: os.chmod(movie_download_dir, 0o777)
            except Exception: pass
            
            # The Auto-Forwarder: Save file from bot to 'Saved Messages' to beat the 5-min deletion timer
            if not in_saved_messages:
                try:
                    logger.info("Forwarding file to Saved Messages to prevent auto-deletion...")
                    safe_msg = await client.forward_messages('me', file_msg)
                    logger.info("✅ File secured in Saved Messages.")
                except Exception as e:
                    logger.warning(f"Failed to forward to Saved Messages, downloading directly: {e}")
                    safe_msg = file_msg
            else:
                safe_msg = file_msg # File is already in Saved Messages from manual fallback

            logger.info(f"📥 Starting download to {movie_download_dir}...")
            size_gb = getattr(getattr(safe_msg, 'document', None), 'size', 0) / 1024 / 1024 / 1024
            await notify(f"📥 '{movie_title}': download started ({size_gb:.2f} GB).")
            progress_state = {'last_logged': 0}
            
            file_path = await client.download_media(
                safe_msg.media, 
                file=movie_download_dir, 
                progress_callback=lambda c, t: download_progress_callback(c, t, progress_state)
            )
            
            logger.info(f"🎉 Download complete! Saved to: {file_path}")
            
            try: os.chmod(file_path, 0o777)
            except Exception: pass
                
            trigger_radarr_import(movie_download_dir)
            await notify(f"🎉 '{movie_title}': download complete. Radarr import triggered.")

    except asyncio.CancelledError:
        logger.info(f"🛑 Telegram download for '{movie_title}' was successfully cancelled by the Radarr progress check.")
        await asyncio.shield(notify(f"🛑 '{movie_title}': Telegram download cancelled - Radarr is handling it."))
        raise
    except Exception as e:
        logger.error(f"Telegram automation failed: {e}")
        await notify(f"❌ '{movie_title}': Telegram automation failed: {e}")

# --- Core Logic & Webhook ---

async def monitor_and_fallback(movie_title, tmdb_id, is_4k=False):
    movie = None
    for attempt in range(15):
        movie = get_radarr_movie(tmdb_id)
        if movie: break
        await asyncio.sleep(2)

    if not movie:
        logger.error(f"Movie TMDB:{tmdb_id} not found in Radarr database after 30 seconds.")
        return
        
    radarr_movie_id = movie["id"]
    original_language = movie.get("originalLanguage", {}).get("name", "").lower()
    
    if not is_4k:
        profile_id = movie.get("qualityProfileId")
        if profile_id:
            profile_name = get_radarr_quality_profile_name(profile_id)
            if any(kw in profile_name.lower() for kw in ["4k", "uhd", "ultra-hd", "ultra hd", "2160"]):
                is_4k = True
    
    logger.info(f"🚀 Queueing Telegram download for '{movie_title}' (Lang: {original_language.title()}, 4K: {is_4k}) while simultaneously monitoring Radarr...")
    
    telegram_task = asyncio.create_task(automate_telegram_download(movie_title, radarr_movie_id, original_language, is_4k))
    
    await asyncio.sleep(RADARR_WAIT_TIME)
    
    if telegram_task.done():
        logger.info(f"⚡ Telegram download for '{movie_title}' finished before Radarr assessment.")
        return

    movie = get_radarr_movie(tmdb_id)
    if movie and movie.get("hasFile"):
        logger.info(f"✅ Radarr successfully downloaded '{movie_title}'. Cancelling the queued/in-progress Telegram download.")
        telegram_task.cancel()
        return
        
    queue_status = check_and_clear_radarr_queue(radarr_movie_id)
    if queue_status == "downloading_fine":
        logger.info(f"📈 Radarr is actively downloading '{movie_title}' without errors. Cancelling the queued/in-progress Telegram download.")
        telegram_task.cancel()
        return
        
    logger.warning(f"⚠️ Radarr failed to securely download '{movie_title}' (Reason: {queue_status}). Allowing Telegram download to continue to completion.")
    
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
        
        status_4k = media.get("status4k", "UNKNOWN")
        is_4k = status_4k not in ["UNKNOWN", None, ""]
        
        if not is_4k:
            four_k_keywords = ["4k", "uhd", "ultra-hd", "ultra hd", "2160"]
            extra = payload.get("extra", [])
            for item in extra:
                name = (item.get("name") or "").lower()
                value = (item.get("value") or "").lower()
                if "quality" in name or "profile" in name:
                    if any(kw in value for kw in four_k_keywords):
                        is_4k = True
                        break
            
            if not is_4k:
                request_obj = payload.get("request", {})
                profile_name = (request_obj.get("profileName") or request_obj.get("qualityProfileName") or "").lower()
                if profile_name and any(kw in profile_name for kw in four_k_keywords):
                    is_4k = True
        
        if movie_title and tmdb_id:
            logger.info(f"🎬 Webhook accepted for '{movie_title}' (4K: {is_4k}). Starting concurrent download race...")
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
