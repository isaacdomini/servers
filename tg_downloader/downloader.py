import os
import asyncio
import math
import shutil
import re
import zipfile
from config import CONCURRENT_CHUNKS, DOWNLOAD_DIR, FINAL_DIR
from utils import query_tmdb, clean_search_term, trigger_jellyfin_rescan, extract_episode_info
from mkv_tools import process_mkv_metadata

MEDIA_EXTS = {'.mkv', '.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm', '.m4v'}

class ProgressTracker:
    def __init__(self, total_bytes):
        self.total_bytes = total_bytes
        self.downloaded_bytes = 0
        self.last_mb = -1
        self.lock = asyncio.Lock()

    async def update(self, byte_count, msg_id):
        async with self.lock:
            self.downloaded_bytes += byte_count
            downloaded_mb = self.downloaded_bytes / (1024 * 1024)
            total_mb = self.total_bytes / (1024 * 1024)
            percent = int((self.downloaded_bytes / self.total_bytes) * 100)
            current_mb_int = int(downloaded_mb)
            if current_mb_int != self.last_mb:
                print(f" [~] Progress (ID: {msg_id}): {percent}% ({downloaded_mb:.1f}/{total_mb:.1f} MB)")
                self.last_mb = current_mb_int

class ActiveDownloadManager:
    def __init__(self):
        self.downloads = {}  # Key: msg_id, Value: metadata dict
        self.lock = asyncio.Lock()

    async def register(self, msg_id, raw_name, tracker, tmp_dir=None):
        async with self.lock:
            self.downloads[msg_id] = {
                "msg_id": msg_id,
                "raw_name": raw_name,
                "custom_title": None,
                "custom_lang": None,
                "custom_dir": None,
                "custom_episode": None,
                "tmp_dir": tmp_dir,
                "tracker": tracker
            }

    def _get_active_id(self):
        """Helper to find the most recent active download ID for sequential texting"""
        if not self.downloads:
            return None
        return max(self.downloads.keys())

    async def update_metadata(self, text):
        async with self.lock:
            active_id = self._get_active_id()
            if not active_id:
                return False
            
            target = self.downloads[active_id]
            if "|" in text:
                parts = [p.strip() for p in text.split("|")]
                if len(parts) >= 1 and parts[0]: target["custom_title"] = parts[0]
                if len(parts) >= 2 and parts[1]: target["custom_lang"] = parts[1].lower()
                if len(parts) >= 3 and parts[2]: target["custom_dir"] = re.sub(r'[\\/:\*\?"<>\|]', '', parts[2])
                if len(parts) >= 4 and parts[3]: target["custom_episode"] = parts[3].upper()
                print(f" [✏️] Multi-override matched for ID {active_id}: {target}")
                return True
            elif not target["custom_title"]:
                target["custom_title"] = text.strip()
                return True
            elif target["custom_title"] and not target["custom_lang"]:
                target["custom_lang"] = text.strip().lower()
                return True
            elif target["custom_title"] and target["custom_lang"] and not target["custom_dir"]:
                target["custom_dir"] = re.sub(r'[\\/:\*\?"<>\|]', '', text.strip())
                return True
            return False

    async def get_status_report(self):
        async with self.lock:
            if not self.downloads:
                return "📂 No active downloads are currently in progress."
            
            reports = []
            for msg_id, target in self.downloads.items():
                tracker = target.get("tracker")
                report = f"📥 **Active Download (ID: {msg_id})**\n• **Target:** `{target['raw_name']}`\n"
                
                if tracker and tracker.total_bytes > 0:
                    downloaded_mb = tracker.downloaded_bytes / (1024 * 1024)
                    total_mb = tracker.total_bytes / (1024 * 1024)
                    percent = int((tracker.downloaded_bytes / tracker.total_bytes) * 100)
                    report += f"• **Progress:** {percent}% ({downloaded_mb:.1f} / {total_mb:.1f} MB)\n"
                elif target.get('tmp_dir') and os.path.exists(target['tmp_dir']):
                    total_size = sum(os.path.getsize(os.path.join(target['tmp_dir'], f)) 
                                     for f in os.listdir(target['tmp_dir']) 
                                     if os.path.isfile(os.path.join(target['tmp_dir'], f)))
                    downloaded_mb = total_size / (1024 * 1024)
                    report += f"• **Progress:** Curl running... {downloaded_mb:.1f} MB pulled so far ⏳\n"
                else:
                    report += "• **Progress:** External curl/HTTP downloading... ⏳\n"
                
                if target['custom_title']: report += f"• **Custom Title:** `{target['custom_title']}`\n"
                if target['custom_lang']: report += f"• **Custom Lang:** `{target['custom_lang']}`\n"
                if target['custom_dir']: report += f"• **Custom Folder:** `{target['custom_dir']}`\n"
                if target['custom_episode']: report += f"• **Custom Episode:** `{target['custom_episode']}`\n"
                
                reports.append(report)
            
            return "\n===============\n".join(reports)

    async def pop(self, msg_id):
        async with self.lock:
            return self.downloads.pop(msg_id, None)

download_manager = ActiveDownloadManager()

async def download_chunk_range(client, message, start_byte, chunk_size, file_descriptor, offset_lock, progress_tracker, msg_id):
    downloaded = 0
    try:
        async for chunk in client.iter_download(message.media, offset=start_byte, request_size=64 * 1024):
            if not chunk: break
            chunk_len = len(chunk)
            if downloaded + chunk_len > chunk_size:
                chunk_len = chunk_size - downloaded
                chunk = chunk[:chunk_len]
            if chunk_len <= 0: break
            async with offset_lock:
                file_descriptor.seek(start_byte + downloaded)
                file_descriptor.write(chunk)
            downloaded += chunk_len
            await progress_tracker.update(chunk_len, msg_id)
            if downloaded >= chunk_size: break
    except Exception as e:
        print(f" [X] Worker crash on ID {msg_id}: {e}")

async def route_media_file(client, initial_path, raw_name, meta, msg_id, is_batch=False):
    """Processes a single media file, assigning metadata and moving it to the library."""
    clean_title, orig_lang, custom_dir, custom_episode = None, None, None, None
    if meta:
        clean_title = meta.get("custom_title")
        orig_lang = meta.get("custom_lang")
        custom_dir = meta.get("custom_dir")
        custom_episode = meta.get("custom_episode")

    # Extract Episode info (Prefer filename if in a batch to prevent overwriting all files with the same S01E01 tag)
    season, episode = extract_episode_info(raw_name)
    if not season and custom_episode and not is_batch:
        s, e = extract_episode_info(custom_episode)
        if s and e:
            season, episode = s, e

    if not clean_title or not orig_lang:
        movie_data = query_tmdb(raw_name)
        if movie_data:
            clean_title = clean_title or movie_data["title"]
            orig_lang = orig_lang or movie_data["orig_lang"]
        else:
            clean_title = clean_title or clean_search_term(raw_name)
            orig_lang = orig_lang or 'und'

    safe_title = re.sub(r'[\\/:\*\?"<>\|]', '', clean_title)
    ext = os.path.splitext(raw_name)[1].lower()
    
    if season and episode:
        final_filename = f"S{season}E{episode}{ext}"
    elif is_batch:
        # Prevents featurettes/extras in a zip from overwriting each other
        final_filename = f"{safe_title} - {os.path.basename(raw_name)}"
    else:
        final_filename = f"{safe_title}{ext}"

    # Only invoke mkvpropedit on actual MKV files
    if ext == '.mkv':
        process_mkv_metadata(initial_path, safe_title, orig_lang)

    target_subdir = custom_dir if custom_dir else (orig_lang if orig_lang in ['en', 'ml'] else 'in')
    base_folder = os.path.join(FINAL_DIR, target_subdir)
