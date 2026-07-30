import re
import os
import requests
from config import TMDB_READ_TOKEN, JELLYFIN_URL, JELLYFIN_API_KEY

def trigger_jellyfin_rescan():
    url = f"{JELLYFIN_URL}/Library/Refresh"
    headers = {"X-MediaBrowser-Token": JELLYFIN_API_KEY, "Accept": "application/json"}
    print(f" [📡] Signaling Jellyfin server at {JELLYFIN_URL} to refresh libraries...")
    try:
        response = requests.post(url, headers=headers, timeout=10)
        if response.status_code in [200, 204]:
            print(" [✓] Jellyfin library scan successfully initiated!")
    except Exception as e:
        print(f" [X] Failed to connect to Jellyfin server: {e}")

def extract_episode_info(text):
    """Extracts season and episode numbers from strings like S01E02."""
    match = re.search(r'(?i)s(\d{1,2})\s*e(\d{1,2})', text)
    if match:
        return match.group(1).zfill(2), match.group(2).zfill(2)
    return None, None

def clean_search_term(filename):
    name, _ = os.path.splitext(filename)
    name = re.sub(r'[\.\-_\(\)\[\]]', ' ', name)
    name = re.sub(r'\b(Malayalam|Hindi|Tamil|Telugu|English|HQ|HDRip|DVDRip|1080p|720p|2160p|4K|x264|x265|HEVC|H\s?264|H\s?265[A-Z0-9]*|DD\+?5\.1|DDP\s?5\.1|WEB\s?DL|WEBL|Bluray|Esub|Sub)\b', ' ', name, flags=re.IGNORECASE)
    name = re.sub(r'\b[A-Z0-9]{1,3}\b', ' ', name, flags=re.IGNORECASE)
    name = re.sub(r'\b(19|20)\d{2}\b', ' ', name)
    
    # Strip TV show episode tags so they don't break the base show search
    name = re.sub(r'(?i)s\d{1,2}\s*e\d{1,2}', ' ', name)
    
    return re.sub(r'\s+', ' ', name).strip()

def query_tmdb(filename):
    search_term = clean_search_term(filename)
    if not search_term:
        search_term, _ = os.path.splitext(filename)
        
    season, _ = extract_episode_info(filename)
    
    # Switch TMDB endpoint if we detect it's a TV Show
    endpoint = "tv" if season else "movie"
    url = f"https://api.themoviedb.org/3/search/{endpoint}"
    
    headers = {"accept": "application/json", "Authorization": f"Bearer {TMDB_READ_TOKEN}"}
    params = {"query": search_term, "include_adult": "true", "language": "en-US"}
    
    try:
        response = requests.get(url, headers=headers, params=params, timeout=10)
        if response.status_code == 200:
            results = response.json().get('results', [])
            if results:
                # TV shows use 'name', whereas movies use 'title'
                title = results[0].get("title") or results[0].get("name")
                return {"title": title, "orig_lang": results[0].get("original_language")}
    except Exception as e:
        print(f" [X] TMDb API error: {e}")
    return None
