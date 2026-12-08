"""Run the installed package through the documented uv command, without test paths."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import tomllib

import pytest
from ruamel.yaml import YAML

from conftest import ROOT


def clean_environment():
    env = dict(os.environ)
    for name in ("PYTHONPATH", "PYTHONHOME", "UV_PROJECT_ENVIRONMENT", "UV_NO_SYNC", "UV_NO_BUILD", "UV_NO_PROJECT"):
        env.pop(name, None)
    env.update(
        UV_OFFLINE="1",
        UV_PYTHON_DOWNLOADS="never",
        UV_CACHE_DIR=os.environ.get("UV_CACHE_DIR", str(Path(tempfile.gettempdir()) / "digital-twin-knowledge-test-uv-cache")),
        PYTHONDONTWRITEBYTECODE="1",
    )
    return env


def uv_command(*python_arguments):
    uv = shutil.which("uv")
    assert uv, "Approved uv executable is required; tests never install tooling"
    return subprocess.run(
        [uv, "run", "--locked", "--project", "services/knowledge", "python", *python_arguments],
        cwd=ROOT,
        env=clean_environment(),
        text=True,
        capture_output=True,
        timeout=30,
    )


def approved_manifest_sources():
    manifest = YAML(typ="safe").load((ROOT / "content/sources.yaml").read_text())
    return [entry for entry in manifest["sources"]
            if entry["visibility"] == "public" and entry["status"] == "approved"]


def snapshot(root):
    return {str(path.relative_to(root)): hashlib.sha256(path.read_bytes()).hexdigest()
            for path in root.rglob("*") if path.is_file()}


def test_installed_package_with_isolated_python():
    configuration = tomllib.loads((ROOT / "services/knowledge/pyproject.toml").read_text())
    assert configuration["build-system"] == {"requires": ["uv_build==0.12.3"], "build-backend": "uv_build"}
    assert configuration["tool"]["uv"].get("package") is not False
    assert "pythonpath" not in configuration["tool"]["pytest"]["ini_options"]
    lock = tomllib.loads((ROOT / "services/knowledge/uv.lock").read_text())
    project = next(p for p in lock["package"] if p["name"] == "digital-twin-knowledge")
    assert project["source"] == {"editable": "."}
    # -I also ignores the current directory, user site and Python environment
    # variables. Import therefore requires the normal installed editable package.
    result = uv_command("-I", "-c", """
import importlib.metadata as metadata
import json
import knowledge
package = metadata.distribution('digital-twin-knowledge')
print(json.dumps({'version': package.version, 'origin': knowledge.__file__,
                  'installation': json.loads(package.read_text('direct_url.json'))}))
""")
    assert result.returncode == 0, "Installed-package import/metadata failed"
    data = json.loads(result.stdout)
    assert data["version"] == "0.1.0"
    assert Path(data["origin"]).resolve() == ROOT / "services/knowledge/src/knowledge/__init__.py"
    assert data["installation"] == {"url": (ROOT / "services/knowledge").as_uri(), "dir_info": {"editable": True}}


def test_documented_uv_cli_real_sources_without_pythonpath(tmp_path, monkeypatch):
    # An ambient poison package cannot mask a missing installation or supply one.
    poison = tmp_path / "knowledge"
    poison.mkdir()
    (poison / "__init__.py").write_text("raise RuntimeError('AMBIENT-PATH-SENTINEL')\n")
    monkeypatch.setenv("PYTHONPATH", str(tmp_path))
    before = snapshot(ROOT / "content")
    first = uv_command("-m", "knowledge.cli", "normalize")
    second = uv_command("-m", "knowledge.cli", "normalize")
    assert first.returncode == second.returncode == 0, "Documented uv CLI failed"
    assert first.stdout == second.stdout
    assert "AMBIENT-PATH-SENTINEL" not in first.stderr + second.stderr
    documents = json.loads(first.stdout)
    assert [document["source"] for document in documents] == approved_manifest_sources()
    assert snapshot(ROOT / "content") == before


def test_uv_cli_rejects_invalid_later_source_without_partial_output(fixture_root):
    path = fixture_root / "content/courses/synthetic-course.md"
    path.write_text(path.read_text().replace("title: Synthetic course fixture", "phone: PRIVATE-PACKAGING-SENTINEL"))
    before = snapshot(fixture_root)
    result = uv_command("-m", "knowledge.cli", "normalize", "--root", str(fixture_root))
    assert result.returncode == 1
    assert result.stdout == ""
    assert "knowledge:" in result.stderr
    assert "PRIVATE-PACKAGING-SENTINEL" not in result.stderr
    assert "Traceback" not in result.stderr and "Synthetic Candidate" not in result.stderr
    assert snapshot(fixture_root) == before


@pytest.mark.parametrize("field,value", [("status", "draft"), ("status", "revoked"), ("visibility", "private")])
def test_uv_cli_publication_filtering(fixture_root, field, value):
    path = fixture_root / "content/sources.yaml"
    original = "approved" if field == "status" else "public"
    path.write_text(path.read_text().replace(f"{field}: {original}", f"{field}: {value}", 1))
    before = snapshot(fixture_root)
    result = uv_command("-m", "knowledge.cli", "normalize", "--root", str(fixture_root))
    assert result.returncode == 0
    assert [d["source"]["id"] for d in json.loads(result.stdout)] == ["course-synthetic"]
    assert snapshot(fixture_root) == before


def test_installed_normalization_denies_network_access():
    result = uv_command("-I", "-c", """
import runpy
import sys

def deny_network(event, arguments):
    if event.startswith('socket.'):
        raise RuntimeError('NETWORK-ACCESS-FORBIDDEN')

sys.addaudithook(deny_network)
sys.argv = ['knowledge.cli', 'normalize']
runpy.run_module('knowledge.cli', run_name='__main__')
""")
    assert result.returncode == 0, "Installed normalization attempted network access or failed"
    assert [document["source"] for document in json.loads(result.stdout)] == approved_manifest_sources()
    assert "NETWORK-ACCESS-FORBIDDEN" not in result.stderr
