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
            choice_idx = int(choice)
            if choice_idx == 0:
                return manual_year_prompt()
            if 1 <= choice_idx <= len(valid_results[:5]):
                selected = valid_results[choice_idx - 1]
                return selected['release_date'][:4], selected['title']

def manual_year_prompt():
    """Fallback for manual year entry."""
    year = input("  ✏️ Enter release year manually (or press Enter to skip): ").strip()
    return year, None

def load_history():
    if os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, 'r') as f:
            return json.load(f)
    return {}

def save_history(history):
    with open(HISTORY_FILE, 'w') as f:
        json.dump(history, f, indent=4)

def main():
    if TMDB_API_KEY == "YOUR_TMDB_API_KEY_HERE":
        print("❌ Please add your TMDb API key to the script.")
        sys.exit(1)

    print(f"📂 Scanning directory: {TARGET_DIR}")
    
    # Load existing history so we can append to it
    history = load_history()

    for root, dirs, files in os.walk(TARGET_DIR):
        for file in files:
            if not file.lower().endswith(VIDEO_EXTS):
                continue

            filepath = os.path.abspath(os.path.join(root, file))
            filename_no_ext, ext = os.path.splitext(file)
            
            # Skip files that already look formatted
            if "[" in filename_no_ext and "]" in filename_no_ext:
                continue

            print(f"\n🎬 Processing: {file}")
            
            clean_title = filename_no_ext.replace('.', ' ').replace('_', ' ').strip()
            
            results = search_tmdb(clean_title)
            year, official_title = resolve_movie_year(clean_title, results)
            
            if not year:
                print("  ⏭️ Skipping: No year provided.")
                continue

            final_title = official_title if official_title else clean_title

            resolution = get_resolution(filepath)
            quality_tag = f"[{DEFAULT_SOURCE}-{resolution}]"

            new_filename = f"{final_title} {year} - {quality_tag}{ext}"
            new_filename = "".join(c for c in new_filename if c not in r'\/:*?"<>|')
            new_filepath = os.path.abspath(os.path.join(root, new_filename))

            if filepath != new_filepath:
                try:
                    os.rename(filepath, new_filepath)
                    print(f"  ✅ Renamed to: {new_filename}")
                    
                    # Store mapping: { CURRENT_NEW_PATH : ORIGINAL_OLD_PATH }
                    history[new_filepath] = filepath
                    save_history(history)
                    
                except Exception as e:
                    print(f"  ❌ Failed to rename: {e}")

if __name__ == "__main__":
    main()
