"""Build an offline reading copy from an explicit list of Athens records."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / 'out/coordination/Athens-Agent-Handoff.zip'
GUIDE = 'docs/coordination/'
PATTERNS = [
    'AGENTS.md', 'README.md', 'LICENSE', 'ATTRIBUTIONS.md',
    'docs/*.md', GUIDE + '*.md', GUIDE + 'tasks.json', GUIDE + 'events.json',
    'docs/city-notes.json', 'docs/scene-reviews/*.json', 'docs/visual-review/WORKFLOW.md',
    'data/history/*.json', 'data/archaeology/*.json', 'data/survey/*.json',
    'data/manifests/anachronisms_406bce.json', 'data/manifests/world_config.json',
    'docs/Athens.geojson', 'docs/Reconstruction.html',
    GUIDE + 'timeline.html', GUIDE + 'timeline-data.js', GUIDE + 'milestones/*.json',
]


def read_sources():
    result = {}
    for pattern in PATTERNS:
        for path in sorted(ROOT.glob(pattern)):
            if path.resolve() != path or not path.is_file():
                raise ValueError(f'Unexpected record {path}')
            result[path.relative_to(ROOT).as_posix()] = path.read_bytes()
    # Copy only published illustrations. Never glob the entire capture archive.
    for name, payload in list(result.items()):
        if not name.startswith(GUIDE + 'milestones/'):
            continue
        entry = json.loads(payload)
        for key in ('image', 'before'):
            if key not in entry:
                continue
            ref = entry[key]
            path = ROOT / ref
            if (not ref.startswith(('docs/visual-review/', GUIDE + 'visuals/'))
                    or path.resolve() != path or path.suffix.lower() not in ('.jpg', '.jpeg', '.webp', '.png')):
                raise ValueError(f'Unexpected illustration {ref}')
            data = path.read_bytes()
            if sha256(data).hexdigest() != entry['hash' if key == 'image' else 'beforeHash']:
                raise ValueError(f'Illustration changed since publication {ref}')
            result[ref] = data
        source = entry['source']
        if source.startswith('docs/') and source.endswith(('.md', '.json')):
            path = ROOT / source
            if path.resolve() != path:
                raise ValueError(f'Unexpected source {source}')
            result[source] = path.read_bytes()
    return result


def export(review=False):
    records = read_sources()
    cli = ['node', 'tools/athens.mjs']
    def check():
        result = subprocess.run(cli + ['check'], cwd=ROOT, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, text=True)
        return result.returncode, result.stdout

    checks = check()
    code, report = checks
    print(report, end='')
    if code and not review:
        raise SystemExit('Handoff unchanged. Resolve outstanding checks or use --review for a separate working copy.')
    target = TARGET.with_name('Athens-Review.zip') if review else TARGET
    subprocess.run(cli + ['board'], cwd=ROOT, check=True)
    html = (ROOT / GUIDE / 'Board.html').read_bytes()
    tasks = json.loads(html.split(b'<script type="application/json" id="tasks">', 1)[1].split(b'</script>', 1)[0])
    current = json.loads(subprocess.check_output(cli + ['json'], cwd=ROOT))
    if not tasks or tasks != current or checks != check() or read_sources() != records:
        raise RuntimeError('Inputs changed during export. Retry after the current edit.')
    records[GUIDE + 'Board.html'] = html
    records['CHECKS.txt'] = report.encode()
    records['tasks-snapshot.json'] = (json.dumps(tasks, ensure_ascii=False, indent=2)+'\n').encode()
    stamp = datetime.now(timezone.utc).isoformat(timespec='seconds')
    status = ('**Review only. Checks failed.** Treat affected records as disputed and see [CHECKS.txt](CHECKS.txt) before use.'
              if code else 'The [register and journal checks](CHECKS.txt) passed. Individual tasks still require independent review.')
    records['START-HERE.md'] = f"""# Athens · summer 406 BCE

{status}

This reading copy contains {len(tasks)} tasks as of {stamp}. Extract the entire archive.
Read [AGENTS.md](AGENTS.md) and the [guide](docs/coordination/README.md).
Open [Board.html](docs/coordination/Board.html) in a browser or read [tasks-snapshot.json](tasks-snapshot.json).
Open the [Historical bible](docs/Reconstruction.html#bible), [atlas](docs/Reconstruction.html)
or [visual timeline](docs/coordination/timeline.html) from the extracted folder.
Look up dated claims in [the evidence register](data/history/athens.json).
Read the assigned [critic charter](docs/coordination/CRITICS.md) and report uncertainty explicitly.

Claims, evidence and decisions belong in the coordinator's current checkout. Do not edit this
snapshot or copy it back over live records. Send your task ID, revision, observations, tests,
remaining objections and evidence paths to the coordinator. The coordinator checks the current
brief before assigning work. The timeline includes its published illustrations. Links to the
game, code, tests, raw captures and external datasets require the full project, as do all commands.
Verify archive members against SHA256SUMS. Refresh with python3 tools/athens-handoff.py there.
""".encode()
    records['SHA256SUMS'] = ''.join(f'{sha256(data).hexdigest()}  {name}\n'
                                    for name, data in sorted(records.items())).encode()
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as folder:
        temp = Path(folder) / target.name
        with zipfile.ZipFile(temp, 'w', compression=zipfile.ZIP_DEFLATED) as bundle:
            for name, data in sorted(records.items()):
                bundle.writestr(name, data)
        with zipfile.ZipFile(temp) as bundle:
            if set(bundle.namelist()) != set(records) or bundle.testzip():
                raise RuntimeError('Incomplete archive')
        temp.replace(target)
    print(f'{target} · {len(records)} files · {len(tasks)} tasks · {stamp}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--review', action='store_true',
                        help='Export a separate review copy with any failed checks flagged.')
    export(parser.parse_args().review)
