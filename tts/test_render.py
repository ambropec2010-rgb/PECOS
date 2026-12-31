"""Test rapido del renderer video: crea un video minuscolo e controlla il file.

Uso: python tts/test_render.py
Esce con 0 se il test passa o se Pillow/ffmpeg mancano (in quel caso salta).
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
RENDER = os.path.join(HERE, 'studio_render.py')


def main():
    try:
        import PIL  # noqa: F401
    except Exception:
        print('SKIP: Pillow non installato')
        return 0
    if not shutil.which('ffmpeg'):
        print('SKIP: ffmpeg non trovato')
        return 0

    with tempfile.TemporaryDirectory() as work:
        out = os.path.join(work, 'test.mp4')
        cfg = {
            'w': 180, 'h': 320, 'fps': 4, 'out': out, 'work': work,
            'title': 'Test', 'captions': False, 'transitions': False,
            'characters': [{'name': 'Leo', 'color': '#3b82d6', 'kind': 'human'}],
            'scenes': [
                {'background': 'city night rain', 'duration': 0.5, 'speaker': 'Leo',
                 'line': 'Prova del renderer', 'action': 'none'},
            ],
        }
        cfg_path = os.path.join(work, 'cfg.json')
        with open(cfg_path, 'w', encoding='utf-8') as fh:
            json.dump(cfg, fh)
        r = subprocess.run([sys.executable, RENDER, cfg_path], capture_output=True, text=True)
        if r.returncode != 0:
            print('ERRORE renderer:', r.stderr.strip() or r.stdout.strip())
            return 1
        if not os.path.exists(out) or os.path.getsize(out) < 1000:
            print('ERRORE: video non creato o vuoto')
            return 1
        print('ok renderer:', r.stdout.strip(), '| file', os.path.getsize(out), 'byte')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
