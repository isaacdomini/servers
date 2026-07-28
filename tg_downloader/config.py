import os

# --- TELEGRAM CONFIG ---
# We use int() because Telethon requires the API_ID to be an integer
API_ID = int(os.environ.get('TELEGRAM_API_ID', 0))
API_HASH = os.environ.get('TELEGRAM_API_HASH', '')

# --- TMDB CONFIG ---
TMDB_READ_TOKEN = os.environ.get('TMDB_READ_TOKEN', '')

# --- JELLYFIN CONFIG ---
JELLYFIN_URL = os.environ.get('JELLYFIN_URL', 'http://your-jellyfin-ip:8096')  
JELLYFIN_API_KEY = os.environ.get('JELLYFIN_API_KEY', '') 

# --- PATHS & SYSTEM ---
DOWNLOAD_DIR = os.environ.get('DOWNLOAD_DIR', '/app/downloads')
FINAL_DIR = os.environ.get('FINAL_DIR', '/app/final_media')
CONCURRENT_CHUNKS = int(os.environ.get('CONCURRENT_CHUNKS', 4))

# --- CONSTANTS ---
LANG_MAPPING = {
    'malayalam': 'mal', 'ml': 'mal',
    'english': 'eng', 'en': 'eng',
    'hindi': 'hin', 'hi': 'hin',
    'tamil': 'tam', 'ta': 'tam',
    'telugu': 'tel', 'te': 'tel',
}

os.makedirs(DOWNLOAD_DIR, exist_ok=True)
os.makedirs(FINAL_DIR, exist_ok=True)


