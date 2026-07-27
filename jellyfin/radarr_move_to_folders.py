import os
import re
import shutil
import sys

# --- Configuration ---
# Change this to the directory you want to process, or leave as "." to run in the current directory
TARGET_DIR = "/mnt/data/jellyfin/in" 
# ---------------------

def main():
    print(f"📂 Scanning directory: {os.path.abspath(TARGET_DIR)}")
    
    # Regex pattern looks for:
    # 1. Any characters (The Title)
    # 2. A space followed by 4 digits (The Year)
    # 3. A space, a hyphen, and the rest of the filename (The Quality + Ext)
    pattern = re.compile(r"^(.*?)\s+(\d{4})\s+-.*$")
    
    moved_count = 0

    for filename in os.listdir(TARGET_DIR):
        filepath = os.path.join(TARGET_DIR, filename)
        
        # We only want to process files, skip directories
        if os.path.isdir(filepath):
            continue
            
        match = pattern.match(filename)
        if match:
            title = match.group(1).strip()
            year = match.group(2).strip()
            
            # Construct the Radarr-friendly folder name
            folder_name = f"{title} ({year})"
            folder_path = os.path.join(TARGET_DIR, folder_name)
            
            # Create the folder if it doesn't already exist
            if not os.path.exists(folder_path):
                os.makedirs(folder_path)
            
            new_filepath = os.path.join(folder_path, filename)
            
            try:
                shutil.move(filepath, new_filepath)
                print(f"  ✅ Moved: '{filename}' ➡️ '{folder_name}/'")
                moved_count += 1
            except Exception as e:
                print(f"  ❌ Error moving '{filename}': {e}")
        else:
            # Silently skip files that don't match the new naming convention
            pass

    print(f"\n✅ Operation complete. Moved {moved_count} files into individual folders.")

if __name__ == "__main__":
    main()
