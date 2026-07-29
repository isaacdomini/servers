import os
import shutil
from telethon import events
from config import FINAL_DIR
from utils import trigger_jellyfin_rescan
from mkv_tools import get_mkv_info_string, edit_mkv_track_manually

def sanitize_path(sub_path):
    """Ensures requested paths don't escape the FINAL_DIR (prevents directory traversal attacks)"""
    if not sub_path: return FINAL_DIR
    target = os.path.abspath(os.path.join(FINAL_DIR, sub_path.strip()))
    if target.startswith(os.path.abspath(FINAL_DIR)):
        return target
    return None

def register_manager_handlers(client):
    
    @client.on(events.NewMessage(pattern=r'^/help'))
    async def handle_help(event):
        help_text = (
            "🛠️ **Jellyfin Telegram Manager** 🛠️\n\n"
            "**Library Commands:**\n"
            "`/ls [path]` - List files in root or subdirectory (e.g. `/ls ml`)\n"
            "`/mv <src> | <dest>` - Move a file (e.g. `/mv in/Spa.mkv | ml/Spa.mkv`)\n"
            "`/rm <file>` - Delete a file permanently\n\n"
            "**MKV Tools:**\n"
            "`/mkvinfo <file>` - View audio and subtitle tracks\n"
            "`/mkvset <file> | <track> | <lang> | <is_default>` - Modify a track\n"
            "   *(Example: `/mkvset ml/Movie.mkv | s2 | eng | 1`)*\n\n"
            "**Global:**\n"
            "`download status` - Check active download progress"
        )
        await event.respond(help_text)

    @client.on(events.NewMessage(pattern=r'^/ls(?: (.*))?'))
    async def handle_ls(event):
        path = event.pattern_match.group(1)
        target_dir = sanitize_path(path)
        
        if not target_dir or not os.path.exists(target_dir):
            return await event.respond("❌ Invalid or missing directory.")
            
        items = os.listdir(target_dir)
        if not items:
            return await event.respond(f"📁 `{path or 'root'}` is empty.")
            
        folders = [f"📁 `{i}/`" for i in items if os.path.isdir(os.path.join(target_dir, i))]
        files = [f"📄 `{i}`" for i in items if os.path.isfile(os.path.join(target_dir, i))]
        
        resp = f"**Contents of `{path or 'Root'}`:**\n" + "\n".join(folders + files)
        await event.respond(resp)

    @client.on(events.NewMessage(pattern=r'^/rm (.*)'))
    async def handle_rm(event):
        target = sanitize_path(event.pattern_match.group(1))
        if not target or not os.path.isfile(target):
            return await event.respond("❌ File not found.")
        
        os.remove(target)
        trigger_jellyfin_rescan()
        await event.respond(f"🗑️ Deleted: `{os.path.basename(target)}`")

    @client.on(events.NewMessage(pattern=r'^/mv (.*?)\s*\|\s*(.*)'))
    async def handle_mv(event):
        src = sanitize_path(event.pattern_match.group(1))
        dest = sanitize_path(event.pattern_match.group(2))
        
        if not src or not os.path.isfile(src): return await event.respond("❌ Source file not found.")
        if not dest: return await event.respond("❌ Invalid destination.")
        
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        shutil.move(src, dest)
        trigger_jellyfin_rescan()
        await event.respond(f"🚚 Moved `{os.path.basename(src)}` to `{event.pattern_match.group(2)}`")

    @client.on(events.NewMessage(pattern=r'^/mkvinfo (.*)'))
    async def handle_mkvinfo(event):
        target = sanitize_path(event.pattern_match.group(1))
        report = get_mkv_info_string(target)
        await event.respond(report)

    @client.on(events.NewMessage(pattern=r'^/mkvset (.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*)'))
    async def handle_mkvset(event):
        target = sanitize_path(event.pattern_match.group(1))
        track = event.pattern_match.group(2)
        lang = event.pattern_match.group(3)
        is_def = event.pattern_match.group(4)
        
        resp = edit_mkv_track_manually(target, track, lang, is_def)
        await event.respond(resp)
