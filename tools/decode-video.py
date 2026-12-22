"""Decode original video frames without rescaling for the Windows OCR audit."""
import cv2, pathlib, sys
root=pathlib.Path('.cache/video-audit')
for path in sorted(pathlib.Path('scope/images/simulator').rglob('*.mp4')):
    cap=cv2.VideoCapture(str(path))
    n=int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    assert n>0
    out=root/path.stem
    out.mkdir(exist_ok=True,parents=True)
    i=0
    while True:
        valid,frame=cap.read()
        if not valid:break
        assert cv2.imwrite(str(out/f'{i:05}.png'),frame,[cv2.IMWRITE_PNG_COMPRESSION,1])
        i+=1
    assert n==i,(path,n,i)
    cap.release()
    print(path.stem,n,flush=True)

