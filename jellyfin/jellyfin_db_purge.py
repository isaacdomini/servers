import sqlite3
import os
import json
import urllib.request

# --- Configuration ---
JELLYFIN_DB = "/opt/jellyfin/config/data/jellyfin.db"

# Your specific path mappings
PATH_MAPPINGS = {
    "/data/tvshows/": "/opt/jellyfin/tvseries/",
    "/data/movies/": "/opt/jellyfin/movies/",
    "/media/": "/opt/jellyfin/media/",
    "/data/ext_media/": "/mnt/jellyfin_remote_media/"
}

# Change to True to actually delete the entries from the database file
COMMIT_CHANGES = False
# ---------------------

def get_mapped_path(container_path):
    for container_base, host_base in PATH_MAPPINGS.items():
        if container_path.startswith(container_base):
            return container_path.replace(container_base, host_base, 1)
    return container_path

def main():
    if not os.path.exists(JELLYFIN_DB):
        print(f"❌ Error: Cannot find database at {JELLYFIN_DB}")
        print("Please verify the path to your /opt/jellyfin/config folder.")
        return

    print(f"📦 Connecting directly to database: {JELLYFIN_DB}")
    conn = sqlite3.connect(JELLYFIN_DB)
    cursor = conn.cursor()

    # Query the raw text data where Jellyfin stores item metadata
    cursor.execute("SELECT Id, Name, Type, data FROM TypedBaseItems WHERE Type IN ('Movie', 'Episode')")
    rows = cursor.fetchall()

    corrupted_ids = []

    print("🔍 Analyzing internal media streams for ghost paths...")
    for row_id, name, item_type, raw_data in rows:
        if not raw_data:
            continue
        
        try:
            # Jellyfin stores the MediaSources array as a serialized JSON blob inside the 'data' column
            item_json = json.loads(raw_data)
            media_sources = item_json.get("MediaSources", [])
            
            for source in media_sources:
                container_path = source.get("Path")
                if not container_path:
                    continue
                
                host_path = get_mapped_path(container_path)
                
                # If the file doesn't exist on the host, flag this database row ID
                if not os.path.exists(host_path):
                    print(f"⚠️  Found Ghost: [{item_type}] {name}")
                    print(f"    └─ Broken Path: {container_path}")
                    corrupted_ids.append(row_id)
                    break # Move to next item once corruption is found
                    
        except Exception as e:
            continue

    print(f"\n--------------------------------------------------")
    if not corrupted_ids:
        print("✅ Clean! No corrupted rows found in the physical database file.")
        conn.close()
        return

    print(f"Found {len(corrupted_ids)} rows with corrupted ghost paths.")

    if COMMIT_CHANGES:
        print(f"\n🗑️  Executing direct database purge...")
        # Create a placeholder string (?, ?, ?) for the SQL query
        placeholders = ','.join('?' for _ in corrupted_ids)
        
        # Nuke the records from the main items table
        cursor.execute(f"DELETE FROM TypedBaseItems WHERE Id IN ({placeholders})", corrupted_ids)
        
        # Nuke any corresponding entries in the ancestry tracking table to prevent foreign key issues
        cursor.execute(f"DELETE FROM Ancestry WHERE ItemId IN ({placeholders})", corrupted_ids)
        
        conn.commit()
        print("✅ Database modification complete!")
    else:
        print("\n💡 DRY RUN: No data was altered.")
        print("   To permanently delete these rows from the database, edit the script,")
        print("   change 'COMMIT_CHANGES = True', and run it again.")

    conn.close()

if __name__ == "__main__":
    main()
