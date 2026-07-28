import asyncio
from telethon import TelegramClient, events
from config import API_ID, API_HASH
from downloader import handle_new_download, handle_external_download, download_manager
from manager import register_manager_handlers

client = TelegramClient('saved_msg_downloader', API_ID, API_HASH)

# Boot up the Jellyfin library manager text commands
register_manager_handlers(client)

# Main Event Loop
@client.on(events.NewMessage)
async def handler(event):
    if event.is_private and event.chat_id == (await client.get_me()).id:
        
        # Case A: A new physical media file lands in Saved Messages
        # Using .file instead of .media prevents WebPage link previews from causing crashes
        if event.message.file:
            asyncio.create_task(handle_new_download(client, event.message))
        
        # Case B: Standard text message (URLs, Curls, or sequential hints)
        elif event.message.text:
            text = event.message.text.strip()
            text_lower = text.lower()
            
            # 1. Jellyfin Manager Commands
            if text.startswith('/'):
                return
            
            # 2. External URI or Curl Command Trigger
            if text_lower.startswith('http://') or text_lower.startswith('https://') or text_lower.startswith('curl '):
                asyncio.create_task(handle_external_download(client, text, event.message.id))
            
            # 3. Status Check Trigger
            elif text_lower == "download status":
                report = await download_manager.get_status_report()
                await event.respond(report)
            
            # 4. Pipeline Metadata Override Trigger
            else:
                was_updated = await download_manager.update_metadata(text)
                if was_updated:
                    print(f" [💬] Registered manual text hint: '{text}'")

if __name__ == '__main__':
    print("🚀 Jellyfin Telegram Integration Booting Up...")
    print("Type /help in your Saved Messages to see available management commands.")
    client.start()
    client.run_until_disconnected()
