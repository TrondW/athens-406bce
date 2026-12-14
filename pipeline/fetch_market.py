"""Fetch the two attributed market assets and bake the game-ready goat."""
import hashlib
import json
import os
import shutil
import subprocess
import urllib.request
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
target = root / 'external_assets' / 'market'
target.mkdir(parents=True, exist_ok=True)
for entry in json.loads((root / 'data/manifests/market.json').read_text()):
    path = target / entry['file']
    if path.exists():
        data = path.read_bytes()
    else:
        req = urllib.request.Request(entry['url'], headers={'User-Agent': 'Athens museum study/1.0'})
        with urllib.request.urlopen(req, timeout=45) as stream:
            data = stream.read()
    if hashlib.sha256(data).hexdigest() != entry['sha256']:
        raise ValueError(f"Changed source file. Check {entry['record']} before updating its checksum.")
    if not path.exists():
        path.write_bytes(data)
with zipfile.ZipFile(target / 'GOAT.obj.zip') as archive:
    goat = target / 'GOAT.obj'
    goat.write_bytes(archive.read('GOAT.obj'))
blender = os.getenv('BLENDER') or shutil.which('blender') or '/Applications/Blender.app/Contents/MacOS/Blender'
subprocess.run([blender, '--background', '--factory-startup', '--python-exit-code', '1',
                '--python', str(root / 'pipeline/bake_goat.py'), '--', str(goat)], check=True)
