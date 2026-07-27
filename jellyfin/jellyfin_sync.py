import os
import json
import urllib.request
import urllib.error

# --- Configuration ---
JELLYFIN_URL = "http://10.0.0.25:8096" # Change if Jellyfin is on a different IP/Port
API_KEY = "9d23c42638a84795acbfbf81646c8976"


# Updated to match your new /mnt/data/jellyfin host structure
PATH_MAPPINGS = {
    "/data/tvshows/": "/mnt/data/jellyfin/tvseries/",
    "/data/movies/": "/mnt/data/jellyfin/movies/",
    "/media/": "/mnt/data/jellyfin/media/",
    "/data/ext_media/": "/mnt/data/jellyfin/"
}

# ALREADY SET TO TRUE FOR DELETION
DELETE_MISSING = True
# ---------------------

def get_mapped_path(container_path):
    for container_base, host_base in PATH_MAPPINGS.items():
        if container_path.startswith(container_base):
            return container_path.replace(container_base, host_base, 1)
    return container_path

def main():
    print("ðFetching ALL Media Sources from Jellyfin API...")
    url = f"{JELLYFIN_URL}/Items?Recursive=true&IncludeItemTypes=Movie,Episode&Fields=MediaSources"
    req = urllib.request.Request(url, headers={"X-Emby-Token": API_KEY, "Content-Type": "application/json"})
    
    try:
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
    except urllib.error.URLError as e:
        print(f"❌ Failed to connect to Jellyfin API: {e}")
        return

    items = data.get("Items", [])
    print(f"✅ Found {len(items)} media items. Cross-referencing all hidden paths...\n")
    
    missing_items = []

    for item in items:
        name = item.get("Name", "Unknown")
        item_id = item.get("Id")
        item_type = item.get("Type")
        media_sources = item.get("MediaSources", [])

        for source in media_sources:
            container_path = source.get("Path")
            if not container_path:
                continue

            host_path = get_mapped_path(container_path)

            if not os.path.exists(host_path):
                missing_items.append((item_id, name, item_type, container_path, host_path))
                break # Only need to flag the item once

    if not missing_items:
        print("✅ Clean! No ghost files found.")
        return

    print(f"⚠️ Found {len(missing_items)} ghost sources hiding in the database.")

    if DELETE_MISSING:
        print("\nð¸ Purging corrupted items from Jellyfin 10.11 API...")
        for item_id, name, item_type, c_path, h_path in missing_items:
            delete_url = f"{JELLYFIN_URL}/Items?ids={item_id}"
            del_req = urllib.request.Request(delete_url, headers={"X-Emby-Token": API_KEY}, method="DELETE")
 


            # New Refresh-to-Kill Command
            # refresh_url = f"{JELLYFIN_URL}/Items/{item_id}/Refresh?MetadataRefreshMode=FullRefresh&ImageRefreshMode=FullRefresh"
            # del_req = urllib.request.Request(refresh_url, headers={"X-Emby-Token": API_KEY, "Content-Type": "application/json"}, method="POST")
 
            try:
                urllib.request.urlopen(del_req)
                print(f" ✅ Removed Corrupted Item: {name}")
            except urllib.error.URLError as e:
                # Catch specific 10.11 locked database errors
                error_msg = e.read().decode() if hasattr(e, 'read') else str(e)
                print(f" ❌ Failed to remove {name}: HTTP {e.code} - {error_msg}")
        
        print("\nðComplete!")
        print("Go to Jellyfin > Dashboard > Libraries and click 'Scan All Libraries' to instantly re-add the valid files.")

if __name__ == "__main__":
    main()
