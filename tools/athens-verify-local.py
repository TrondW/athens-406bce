"""Rehearse the shared desk on a private local copy. No publishing or staging.

Run with Python 3.12+ and the repo's Node dependencies installed. The reference
is the locally cached upstream commit. A successful overlay is not a clean pass.
"""
import argparse
import hashlib
import json
import os
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parents[1]
DESK = 'docs/coordination/'
# Only source, registers and deliberate evidence may enter the local rehearsal.
TREE = ('docs', 'tools', 'test', 'src', 'data', 'pipeline', 'package.json',
        'package-lock.json', 'AGENTS.md', 'README.md', 'ATTRIBUTIONS.md',
        'LICENSE', '.github', '.gitignore', 'CLAUDE.md', 'GEMINI.md', 'index.html')
RAW = ('docs/coordination/evidence', 'docs/coordination/visuals', 'docs/visual-review')
FORMATS = set('.js .mjs .json .jsonl .html .md .py .txt .jpg .jpeg .png .mp4 .webp .svg .sha256 .patch .csv .sh .zsh'.split())


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def local_path(root, name):
    p = root / name
    if (not name or name.split('/')[0] not in TREE or p.resolve() != p
            or p.relative_to(root).as_posix() != name or not p.is_file()):
        raise ValueError('Expected a regular project file: ' + name)
    return p


def overlay(root, target, names):
    def copy(name):
        src = local_path(root, name)
        dst = target / name
        if dst.resolve() != dst:
            raise ValueError('Unexpected target link: ' + name)
        dst.parent.mkdir(parents=True, exist_ok=True)
        data = src.read_bytes()
        dst.write_bytes(data)
        return name, digest(data)
    with ThreadPoolExecutor(max_workers=4) as pool:
        return dict(pool.map(copy, sorted(names)))


def check_snapshot(root, hashes):
    def check(item):
        name, expected = item
        if digest(local_path(root, name).read_bytes()) != expected:
            raise RuntimeError('Source changed during rehearsal: ' + name)

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(check, hashes.items()))


def check_spelling(root, name, listings):
    parent = root
    for part in Path(name).parts:
        if parent not in listings:
            listings[parent] = set(os.listdir(parent))
        if part not in listings[parent]:
            raise ValueError('Missing or miscapitalized local path: ' + name)
        parent /= part


def field_links(root):
    """Verify actual local field references, reporting them separately from source."""
    refs, listings = set(), {}
    for doc in [root / 'AGENTS.md', *(root / DESK).glob('*.md')]:
        for link in re.findall(r'\]\(([^)\s]+)\)', doc.read_text()):
            if link.startswith(('http:', 'https:', 'mailto:', '#')):
                continue
            dest = Path(os.path.normpath(doc.parent / re.split('[?#]', link)[0]))
            if dest == root / DESK / "Board.html":
                continue  # Generated after attaching local references.
            if dest.is_relative_to(root / 'out') or (
                    dest.is_relative_to(root / DESK / 'evidence') and
                    dest.suffix in {'.log', '.glb'}):
                refs.add(dest.relative_to(root).as_posix())
            else:
                check_spelling(root, dest.relative_to(root).as_posix(), listings)
    return sorted(refs)


def field_inventory(source, refs):
    records, listings = {}, {}
    for name in refs:
        check_spelling(source, name, listings)
        p = source / name
        if p.resolve() != p or not (p.is_file() or p.is_dir()):
            raise ValueError('Missing local field reference: ' + name)
        if p.is_dir() and p.suffix.lower() in {'.jpg', '.jpeg', '.png', '.webp', '.glb', '.log', '.json', '.mp4'}:
            raise ValueError('Expected a regular field file: ' + name)
        # Directory contents are deliberately outside the verification scope.
        records[name] = None if p.is_dir() else digest(p.read_bytes())
    return records


def review_files(source, root):
    """Gather exactly the named rounds and frames, not the whole capture archive."""
    names = set()
    for note in (root / 'docs/scene-reviews').glob('*.json'):
        review = json.loads(note.read_bytes())
        passes = review.get('passes', [])
        if len(passes) != 2:
            continue
        rounds = [x.get('round') for x in passes] + [review.get('contrast')]
        if not all(isinstance(r, str) and re.fullmatch('[a-z0-9-]{1,38}', r)
                   for r in rounds) or len(set(rounds)) != 3:
            continue
        for run_id in rounds:
            folder = Path('out/city-review') / note.stem / run_id
            report = folder / 'capture.json'
            path = source / report
            if not path.exists():
                continue  # The original gate reports the missing archive.
            if path.resolve() != path or not path.is_file():
                raise ValueError('Unexpected archive link: ' + str(report))
            names.add(str(report))
            for frame in json.loads(path.read_bytes())['frames']:
                if not re.fullmatch('[a-z0-9-]+', frame['id']):
                    raise ValueError('Invalid camera in ' + str(report))
                names.add(str(folder / (frame['id'] + '.jpg')))
    return names


def attach_local_refs(source, root):
    refs = field_inventory(source, sorted(set(field_links(root)) | review_files(source, root)))
    for name in refs:
        p, dst = source / name, root / name
        # Never create directories through a previously attached link.
        if dst.resolve() != dst or dst.exists():
            raise ValueError('Conflicting field reference: ' + name)
        dst.parent.mkdir(parents=True, exist_ok=True)
        if p.is_dir():
            dst.mkdir()  # Only the verified directory entry and enumerated files.
        else:
            data = p.read_bytes()
            if digest(data) != refs[name]:
                raise RuntimeError('Field file changed during copy: ' + name)
            dst.write_bytes(data)
    return refs


def run(root, *args, required=True):
    proc = subprocess.run(['node', *args], cwd=root, capture_output=True,
                          text=True, timeout=120)
    if required and proc.returncode:
        error = (proc.stderr[-2000:] or proc.stdout[-2000:]).replace(str(root), '<copy>')
        raise RuntimeError(' '.join(args) + ' failed: ' + error)
    return proc


def supplement(ref):
    changes = git('diff', '--name-only', '--no-renames', '-z', ref, '--', *TREE)
    additions = git('ls-files', '-z', '--others', '--exclude-standard', '--', *TREE)
    # Raw evidence is kept out of git by .gitignore, but it belongs to a check of this folder.
    additions += git('ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--', *RAW)
    names = set(filter(None, changes.decode().split('\0')))
    for name in filter(None, additions.decode().split('\0')):
        if name == DESK + 'Board.html':
            continue
        if name in ('docs/Athens.geojson', 'docs/Reconstruction.html', 'docs/city-notes.json',
                    'data/openember-hearth.bin', 'tools/openember/LICENSE'):
            names.add(name)
        if name.startswith(('docs/coordination/', 'docs/scene-reviews/',
                            'docs/visual-review/', 'src/', 'test/', 'tools/')):
            if Path(name).suffix.lower() in FORMATS and not any(
                    part.startswith('.') for part in Path(name).parts):
                names.add(name)
    return names


def verify():
    ref = git('rev-parse', '@{u}').decode().strip()
    with tempfile.TemporaryDirectory(prefix='athens-desk-') as tmp:
        root = Path(tmp).resolve()
        with tempfile.TemporaryFile() as packed:
            subprocess.run(['git', 'archive', ref, '--', *TREE], cwd=ROOT,
                           check=True, stdout=packed)
            packed.seek(0)
            with tarfile.open(fileobj=packed) as archive:
                if any(not (m.isdir() or m.isfile()) for m in archive):
                    raise ValueError('Unexpected link in tracked source')
                archive.extractall(root, filter='data')
        # Local dependency installation only. Never copy caches or fetch packages.
        (root / 'node_modules').symlink_to((ROOT / 'node_modules').resolve(), target_is_directory=True)
        base = run(root, 'tools/athens.mjs', 'check', required=False)
        problem = next((s for s in base.stderr.splitlines() if 'Error' in s), '')
        manifest = overlay(ROOT, root, supplement(ref))
        refs = attach_local_refs(ROOT, root)
        run(root, 'tools/athens.mjs', 'board')
        check_spelling(root, DESK + 'Board.html', {})
        report = run(root, 'tools/athens.mjs', 'check')
        run(root, 'tools/reconstruct.mjs', 'check')
        rows = json.loads(run(root, 'tools/athens.mjs', 'json').stdout)
        original = json.loads(run(ROOT, 'tools/athens.mjs', 'json').stdout)
        if rows != original:
            old = {r['id']: r for r in original}
            changed = [r['id'] for r in rows if old.get(r['id']) != r]
            raise RuntimeError('Task rows differ from the working tree: ' + str(changed[:10]))
        check_snapshot(ROOT, manifest)
        if set(manifest) != supplement(ref) or git('rev-parse', '@{u}').decode().strip() != ref:
            raise RuntimeError('File inventory or tracking ref changed, retry')
        if field_inventory(ROOT, refs) != refs:
            raise RuntimeError('Field reference changed during rehearsal')
        return dict(localOnly=True, scope="selected source with installed Node dependencies", tracking=ref, trackingCheck=base.returncode,
                    trackingError=problem.replace(str(root), '<copy>'),
                    overlayCheck=report.stdout.strip().splitlines(), rows=len(rows),
                    accepted=sum(r['status']=='accepted' for r in rows),
                    localFiles=len(manifest), fieldFileCount=sum(v is not None for v in refs.values()),
                    fieldDirectoryCount=sum(v is None for v in refs.values()),
                    fieldReferences=refs, hashes=manifest)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--manifest', action='store_true', help='Include private file paths and digests')
    args = parser.parse_args()
    result = verify()
    if not args.manifest:
        for key in ('hashes', 'fieldReferences'):
            values = result.pop(key)
            result[key + 'Digest'] = digest(json.dumps(values, sort_keys=True).encode())
    print(json.dumps(result, indent=2))
