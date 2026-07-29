import os
import subprocess
import enzyme
from config import LANG_MAPPING

def process_mkv_metadata(file_path, clean_title, original_lang_code):
    """Automated initial track processing when a file is first downloaded."""
    print(f" [⚙️] Starting MKV modifications for: {os.path.basename(file_path)}")
    cmd = ['mkvpropedit', file_path, '--edit', 'info', '--set', f'title={clean_title}']
    
    try:
        with open(file_path, 'rb') as f:
            mkv = enzyme.MKV(f)
        
        for idx, track in enumerate(mkv.video_tracks, start=1):
            cmd.extend(['--edit', f'track:v{idx}', '--delete', 'name', '--set', 'language=und'])
                
        for idx, track in enumerate(mkv.audio_tracks, start=1):
            cmd.extend(['--edit', f'track:a{idx}', '--delete', 'name'])
            codec = str(track.codec_id).lower() if track.codec_id else ''
            is_dd51 = 'a_ac3' in codec or 'a_eac3' in codec
            target_lang = LANG_MAPPING.get(original_lang_code, original_lang_code if len(original_lang_code) == 3 else 'und')
            cmd.extend(['--set', f'language={target_lang}'])
            
            if target_lang != 'und' and is_dd51:
                cmd.extend(['--set', 'flag-default=1'])
            else:
                cmd.extend(['--set', 'flag-default=0'])
                
        has_set_default_sub = False
        for idx, track in enumerate(mkv.subtitle_tracks, start=1):
            cmd.extend(['--edit', f'track:s{idx}', '--delete', 'name'])
            orig_sub_lang = str(track.language).lower() if track.language else 'und'
            cmd.extend(['--set', f'language={orig_sub_lang}'])
            
            if orig_sub_lang == 'eng' and not has_set_default_sub:
                cmd.extend(['--set', 'flag-default=1'])
                has_set_default_sub = True
            else:
                cmd.extend(['--set', 'flag-default=0'])

        subprocess.run(cmd, check=True)
        print(f" [✓] Successfully re-muxed internal properties for {clean_title}")
    except Exception as e:
        print(f" [X] Internal metadata mutation engine failure: {e}")

def get_mkv_info_string(file_path):
    """Returns a nicely formatted string of tracks for Telegram."""
    if not os.path.exists(file_path):
        return "❌ File not found."
    try:
        with open(file_path, 'rb') as f:
            mkv = enzyme.MKV(f)
            
        report = f"🎬 **MKV Details:** `{os.path.basename(file_path)}`\n"
        report += f"🏷️ **Title:** {mkv.info.title if mkv.info and mkv.info.title else 'None'}\n\n"
        
        report += "**🔊 Audio Tracks**\n"
        for idx, t in enumerate(mkv.audio_tracks, start=1):
            lang = t.language or 'und'
            default = '✅' if t.default else '❌'
            codec = str(t.codec_id).replace('A_', '')
            report += f"`a{idx}`: {lang.upper()} | Default: {default} | {codec}\n"
            
        report += "\n**💬 Subtitle Tracks**\n"
        for idx, t in enumerate(mkv.subtitle_tracks, start=1):
            lang = t.language or 'und'
            default = '✅' if t.default else '❌'
            report += f"`s{idx}`: {lang.upper()} | Default: {default}\n"
            
        return report
    except Exception as e:
        return f"❌ Error reading MKV: {e}"

def edit_mkv_track_manually(file_path, track_id, lang, is_default):
    """Executes a targeted mkvpropedit command via Telegram request."""
    if not os.path.exists(file_path):
        return "❌ File not found."
    
    # Ensure is_default is cleanly 1 or 0
    flag_val = "1" if str(is_default).strip() in ['1', 'true', 'yes'] else "0"
    
    cmd = [
        'mkvpropedit', file_path, 
        '--edit', f'track:{track_id.strip()}', 
        '--set', f'language={lang.strip().lower()}', 
        '--set', f'flag-default={flag_val}'
    ]
    
    try:
        subprocess.run(cmd, check=True, capture_output=True, text=True)
        return f"✅ Successfully updated track `{track_id}` in `{os.path.basename(file_path)}`.\nNew Lang: {lang}, Default: {flag_val}"
    except subprocess.CalledProcessError as e:
        return f"❌ mkvpropedit failed:\n`{e.stderr}`"
