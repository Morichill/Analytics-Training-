"""Benchmark the folder CLI on a reproducible camera-only workload."""
import json
import platform
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = ROOT / 'docs/acceptance/0.70.0/reference-project.asproj'

# A fresh process gives every stage its own peak resident set measurement.
MEASURE = """
const replay = require('./project-cli.cjs')
const start = performance.now()
replay(process.argv.slice(1)).then(code => {
  const ms = Math.round(performance.now() - start)
  console.error(JSON.stringify({ms, peakKiB: process.resourceUsage().maxRSS}))
  process.exitCode = code
})
"""


def measure(folder, name, options, expected_code, totals):
    command = [
        'node', '--max-old-space-size=256', '-e', MEASURE, '--',
        '--batch-dir', str(folder / 'projects'),
        '--output-dir', str(folder / 'reports'), *options,
    ]
    result = subprocess.run(command, cwd=ROOT, capture_output=True, timeout=600)
    if result.returncode != expected_code or not result.stdout:
        raise RuntimeError(f'{name} failed ({result.returncode}): {result.stderr.decode()}')
    actual = json.loads(result.stdout)['totals']
    if actual != totals:
        raise ValueError(f'{name} expected {totals}, got {actual}')
    timing = json.loads(result.stderr.splitlines()[-1])
    print(json.dumps({'stage': name, **timing, 'totals': actual}), flush=True)


def benchmark(folder):
    archive = REFERENCE.read_bytes()
    failures = []
    for group in range(16):
        directory = folder / 'projects' / f'{group:02d}'
        directory.mkdir(parents=True)
        for index in range(16):
            path = directory / f'{index:02d}.asproj'
            if index == 0:
                failures.append(path)
                path.write_bytes(b'invalid')
            else:
                path.write_bytes(archive)

    print(json.dumps({
        'platform': platform.platform(),
        'node': subprocess.check_output(['node', '-v'], text=True).strip(),
        'sourceBytes': len(archive),
        'oldSpaceMiB': 256,
    }), flush=True)
    measure(folder, 'initial', ['--method', 'camera'], 2,
            dict(total=256, match=240, needs_review=0, error=16))
    for path in failures:
        path.write_bytes(archive)
    selected = ['--retry-errors', '--only', '03/00.asproj', '--only', '12/00.asproj']
    measure(folder, 'preview', [*selected, '--dry-run'], 0,
            dict(total=256, retry=2, keep=254))
    measure(folder, 'selective', selected, 2,
            dict(total=256, match=242, needs_review=0, error=14))
    complete = dict(total=256, match=256, needs_review=0, error=0)
    measure(folder, 'remaining', ['--retry-errors'], 0, complete)
    measure(folder, 'resume', ['--resume'], 0, complete)


if __name__ == '__main__':
    cache = ROOT / '.cache'
    cache.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=cache, prefix='benchmark-folder-') as tmp:
        benchmark(Path(tmp))
