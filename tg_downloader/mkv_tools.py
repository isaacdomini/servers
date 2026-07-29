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
