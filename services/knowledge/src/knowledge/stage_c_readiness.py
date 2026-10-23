"""Pure offline build-input inventory and fixed future execution description.

No downloads, authorization files, credentials, subprocesses or database operations.
This catalog is provenance metadata, never execution permission.
"""
import hashlib
from importlib.metadata import metadata
import json
from pathlib import Path
import re
import tomllib
from urllib.parse import urlparse

from packaging.markers import Marker
from packaging.tags import cpython_tags, compatible_tags
from packaging.utils import parse_wheel_filename

from .database_target import IsolationError
from .normalize import canonical_json

ROOT = Path(__file__).resolve().parents[4]
CATALOG = 'services/knowledge/docker/stage-c-artifacts.json'
BASE_DIGEST = 'sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3'
PYTHON_SOURCE_SHA256 = '7e32597b99e5d9a39abed35de4693fa169df3e5850d4c334337ffd6a19a36db6'
ENVIRONMENT = dict(implementation_name='cpython', implementation_version='3.14.5', os_name='posix',
    platform_machine='x86_64', platform_python_implementation='CPython', platform_release='',
    platform_system='Linux', platform_version='', python_full_version='3.14.5', python_version='3.14', extra='')
CONTRACTS = ('normalized-document.schema.json', 'cv.schema.json', 'course.schema.json', 'sources.schema.json')


def sha(path):
    if not path.is_file() or path.is_symlink() or any(p.is_symlink() for p in path.parents):
        raise IsolationError()
    return hashlib.sha256(path.read_bytes()).hexdigest()


def linux_dependencies(lock):
    """Project already resolved by uv; project Linux markers without re-resolving."""
    packages = {p['name']: p for p in lock['package']}
    queue = list(packages['digital-twin-knowledge']['dependencies'])
    seen = set()
    result = {}
    platforms = [f'manylinux_2_{minor}_x86_64' for minor in range(36, 4, -1)] + ['manylinux2014_x86_64', 'manylinux2010_x86_64', 'manylinux1_x86_64']
    tags = list(cpython_tags((3, 14), abis=['cp314'], platforms=platforms)) + list(compatible_tags((3, 14), interpreter='cp314', platforms=platforms))
    ranks = {tag: index for index, tag in reversed(list(enumerate(tags)))}
    while queue:
        edge = queue.pop(0)
        if edge.get('marker') and not Marker(edge['marker']).evaluate(ENVIRONMENT):
            continue
        name = edge['name']
        extras = tuple(sorted(edge.get('extra', [])))
        if (name, extras) in seen:
            continue
        seen.add((name, extras))
        package = packages[name]
        queue.extend(package.get('dependencies', []))
        for extra in extras:
            queue.extend(package.get('optional-dependencies', {}).get(extra, []))
        choices = []
        for wheel in package.get('wheels', []):
            url = urlparse(wheel['url'])
            if url.scheme != 'https' or url.hostname != 'files.pythonhosted.org':
                raise IsolationError()
            _, version, _, wheel_tags = parse_wheel_filename(Path(url.path).name)
            scores = [ranks[t] for t in wheel_tags if t in ranks]
            if scores and str(version) == package['version']:
                choices.append((min(scores), wheel['url'], wheel))
        if not choices:
            raise IsolationError()
        selected = min(choices)[2]
        info = metadata(name)
        classifiers = [v for v in info.get_all('Classifier', []) if v.startswith('License ::')]
        license_text = info.get('License-Expression') or info.get('License') or '; '.join(classifiers) or 'Unresolved; review required'
        result[name] = dict(version=package['version'], url=selected['url'], sha256=selected['hash'].removeprefix('sha256:'),
            license=license_text.splitlines()[0][:200], dependencies=package.get('dependencies', []),
            optional_dependencies={e: package.get('optional-dependencies', {}).get(e, []) for e in extras},
            extras=list(extras), hash_status='approved-lock-metadata; wheel bytes not verified in this stage',
            local_status='host distribution installed; target wheel archive availability unverified')
    return dict(sorted(result.items()))


def build_catalog(root=ROOT):
    root = Path(root).resolve(strict=True)
    source = root / 'services/knowledge/src/knowledge'
    # Application packaging only. Never discover corpus documents through a glob.
    paths = sorted(source.rglob('*.py'))
    paths += [root / 'contracts' / name for name in CONTRACTS]
    paths += [root / name for name in ('services/knowledge/pyproject.toml', 'services/knowledge/uv.lock', 'LICENSE')]
    application = {p.relative_to(root).as_posix(): sha(p) for p in paths}
    fixtures = {name: sha(root / name) for name in ('tests/fixtures/cv/valid.md', 'tests/fixtures/courses/valid.md')}
    from .tokenizer import ARTIFACT, SHA256, SIZE
    if sha(ARTIFACT) != SHA256 or ARTIFACT.stat().st_size != SIZE:
        raise IsolationError()
    lock_path = root / 'services/knowledge/uv.lock'
    lock = tomllib.loads(lock_path.read_text())
    return dict(version=1, execution_permission=False, target='linux/amd64; Debian bookworm glibc 2.36; CPython 3.14.5',
        base_image_digest=BASE_DIGEST, base_local_status='historical cache evidence only; no daemon inspection',
        python_source=dict(name='Python-3.14.5.tar.xz', url='https://www.python.org/ftp/python/3.14.5/Python-3.14.5.tar.xz',
            sha256=PYTHON_SOURCE_SHA256, hash_status='published python.org release checksum; bytes not acquired',
            license='PSF-2.0 and bundled component notices', local_status='no approved Linux runtime artifact',
            acquisition_authorized=False),
        lock_sha256=sha(lock_path), dependencies=linux_dependencies(lock), application_files=application,
        build_files={name: sha(root / 'services/knowledge/docker' / name)
                     for name in ('stage-c.Dockerfile', 'stage-c-entry.py', '.dockerignore', 'stage-c-runtime.json')},
        application_inputs_sha256=hashlib.sha256(canonical_json(application).encode()).hexdigest(),
        fixtures=fixtures, tokenizer=dict(sha256=SHA256, size=SIZE, local_status='approved bytes verified locally',
            destination='application/services/knowledge/.cache/tokenizers/voyage-context-4/8ca946072a18e398cd61f2ad0243b56d0350b1db/tokenizer.json'),
        unresolved=['Linux runtime/toolchain/shared-library closure and exact build artifact hashes',
            'source/runtime security and redistribution review', 'assembled runtime/application/fixture archive hashes',
            'authorized build procedure and final derived image ID/digest',
            'derived-image authorization/receipt/cleanup handoff; execution remains disabled'])


def fixed_indexer_command(container_id):
    """Reviewable future argv only; never runs Docker or accepts commands/paths."""
    if not isinstance(container_id, str) or not re.fullmatch('[a-f0-9]{64}', container_id):
        raise IsolationError()
    return ['exec', '--user', '39431:39431', '--workdir', '/opt/digital-twin', container_id, '/usr/bin/env', '-i',
        'PATH=/usr/bin:/bin', 'LANG=C.UTF-8', 'HOME=/nonexistent',
        '/usr/bin/timeout', '--signal=TERM', '--kill-after=5s', '180s',
        '/opt/digital-twin/runtime/bin/python3.14', '-I', '-B', '/opt/digital-twin/stage-c-entry.py']


def main():
    print(json.dumps(build_catalog(), sort_keys=True, indent=2))


if __name__ == '__main__':
    main()
