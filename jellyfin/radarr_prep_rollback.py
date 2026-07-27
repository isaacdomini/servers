import os
import json

HISTORY_FILE = "rename_history.json"

def main():
    if not os.path.exists(HISTORY_FILE):
        print(f"❌ No history file found at {HISTORY_FILE}. Nothing to roll back.")
        return

    print("⏪ Initializing Rollback Protocol...")
    
    with open(HISTORY_FILE, 'r') as f:
        history = json.load(f)

    if not history:
        print("✅ History file is empty. Nothing to do.")
        return

    success_count = 0
    failed_items = {}

    for current_new_path, original_old_path in list(history.items()):
        if os.path.exists(current_new_path):
            try:
                os.rename(current_new_path, original_old_path)
                print(f"  ✅ Reverted: {os.path.basename(original_old_path)}")
                success_count += 1
            except Exception as e:
                print(f"  ❌ Failed to revert {os.path.basename(current_new_path)}: {e}")
                failed_items[current_new_path] = original_old_path
        else:
            print(f"  ⚠️ Skipping: Could not find {os.path.basename(current_new_path)} (Was it moved?)")
            failed_items[current_new_path] = original_old_path

    # Overwrite the history file with only the items that failed to roll back
    with open(HISTORY_FILE, 'w') as f:
        json.dump(failed_items, f, indent=4)

    print(f"\n🔄 Rollback complete. Successfully reverted {success_count} files.")
    
    if not failed_items:
        os.remove(HISTORY_FILE)
        print("🗑️ History file cleared.")
    else:
        print(f"⚠️ {len(failed_items)} items could not be reverted. They remain in the history log.")

if __name__ == "__main__":
    main()
