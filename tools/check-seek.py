"""Compare the green channel sampled on a 19-pixel grid with OpenCV frames."""
from collections import defaultdict
from pathlib import Path
import cv2
import json
import numpy as np
import sys

def compare(rows, expected, exhaustive=False):
    errors = defaultdict(list)
    seen = set()
    for row in rows:
        key = (row['id'], row['frame'])
        assert key not in seen, key
        seen.add(key)
        path = Path('.cache/video-audit', row['id'], f"{row['frame']:05}.png")
        image = cv2.imread(str(path))
        assert image is not None, path
        reference = image[5::19, 5::19, 1].flatten()
        samples = np.asarray(row['samples'])
        assert samples.shape == reference.shape, key
        error = float(np.abs(reference - samples).mean())
        errors[row['id']].append(error)
        if not exhaustive:
            print(*key, round(error, 3))
    assert len(seen) == expected, len(seen)
    print('clip,frames,mean_green_mae,max_green_mae,over_threshold')
    for clip, values in errors.items():
        print(f'{clip},{len(values)},{np.mean(values):.6f},{max(values):.6f},{sum(x >= 4 for x in values)}')
    assert all(max(v) < 4 for v in errors.values()), 'Frame errors exceed tolerance'

if '--all' in sys.argv:
    with Path('.cache/all-frames.ndjson').open(encoding='utf-8') as stream:
        compare(map(json.loads, stream), 5046, exhaustive=True)
else:
    compare(json.loads(Path('.cache/seek.json').read_text()), 60)
