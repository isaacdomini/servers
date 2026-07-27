import os
import sys
import json
import urllib.parse
import urllib.request
import subprocess

# --- Configuration ---
TMDB_API_KEY = "0b036c44da818b73c01250f42a653af1"
TARGET_DIR = "/mnt/data/jellyfin/in"

# Radarr requires a source (Bluray, WEBDL, HDTV, etc.) to pair with the resolution.
DEFAULT_SOURCE = "WEBDL" 

# Log file for rollbacks
HISTORY_FILE = "rename_history.json"

# Supported video extensions
VIDEO_EXTS = ('.mkv', '.mp4', '.avi', '.mov')
# ---------------------

def get_resolution(filepath):
    """Uses ffprobe to extract the video height and map it to a standard resolution."""
    try:
        cmd = [
            'ffprobe', '-v', 'error', 
            '-select_streams', 'v:0', 
            '-show_entries', 'stream=height', 
            '-of', 'default=noprint_wrappers=1:nokey=1', 
            filepath
        ]
        output = subprocess.check_output(cmd, text=True).strip()
        height = int(output)
        
        if height > 1400: return "2160p"
        elif height > 800: return "1080p"
        elif height > 600: return "720p"
        elif height > 400: return "480p"
        else: return "SD"
    except Exception as e:
        print(f"  ⚠️ Error inspecting file: {e}")
        return "Unknown"

def search_tmdb(title):
    """Searches TMDb for the movie title and strictly forces English/Romanized text output."""
    query = urllib.parse.quote(title)
    url = f"https://api.themoviedb.org/3/search/movie?api_key={TMDB_API_KEY}&query={query}&language=en-US&page=1"
    
    try:
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            return data.get('results', [])
    except urllib.error.URLError as e:
        print(f"  ❌ TMDb API Error: {e}")
        return []

def resolve_movie_year(title, results):
    """Handles logic for finding the year, with manual fallback."""
    if not results:
        print(f"  ❌ No results found for '{title}'.")
        return manual_year_prompt()

    # Filter out results without release dates
    valid_results = [r for r in results if r.get('release_date')]

    if len(valid_results) == 1:
        return valid_results[0]['release_date'][:4], valid_results[0]['title']

    print(f"\n  ⚠️ Multiple matches found for '{title}':")
    for i, res in enumerate(valid_results[:5]): 
        year = res['release_date'][:4]
        print(f"    [{i + 1}] {res['title']} ({year})")
    print("    [0] None of these (Enter manually)")

    while True:
        choice = input("  Select correct movie (0-5) or press Enter for #1: ").strip()
        if not choice:
            return valid_results[0]['release_date'][:4], valid_results[0]['title']
        if choice.isdigit():
