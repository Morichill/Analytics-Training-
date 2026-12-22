"""Compare sampled green channel with raw frames from decode-video.py."""
from pathlib import Path
import cv2,json,numpy as np
rows=json.loads(Path('.cache/seek.json').read_text())
assert len(rows)==60
for row in rows:
    path=Path('.cache/video-audit',row['id'],f"{row['frame']:05}.png")
    ref=cv2.imread(str(path))[5::19,5::19,1].flatten()
    error=np.abs(ref-np.array(row['samples'])).mean()
    print(row['id'],row['frame'],round(float(error),3))
    assert error < 4,path
