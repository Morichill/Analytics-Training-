from pathlib import Path
import concurrent.futures as cf, hashlib, time, sys, threading
import requests
local=threading.local()
def get(name):
    file=Path('scope',name)
    if not hasattr(local,'session'): local.session=requests.Session()
    for attempt in range(5):
        try:
            if file.exists(): b=file.read_bytes()
            else:
                r=local.session.get('https://myscope.training/'+name,timeout=(15,100))
                r.raise_for_status()
                b=r.content
            sig={'.jpg':b'\xff\xd8','.png':b'\x89PNG','.gif':b'GIF'}
            if not b.startswith(sig.get(file.suffix,b'')) or not b or b'<html' in b[:500].lower() or (file.suffix=='.mp4' and b'ftyp' not in b[:40]) or (file.suffix=='.svg' and b'<svg' not in b[:2000]):
                raise ValueError('bad format')
            if not file.exists():
                file.parent.mkdir(parents=True,exist_ok=True)
                file.write_bytes(b)
            return hashlib.sha256(b).hexdigest()+'  '+file.as_posix()
        except Exception as e:
            if attempt==4:
                print(name,e,flush=True)
                return ''
            time.sleep(2**attempt)
names=Path('tools/data.txt').read_text().splitlines()
with cf.ThreadPoolExecutor(6) as pool:
    rows=[]
    for i,x in enumerate(pool.map(get,names)):
        rows.append(x)
        if i%100==0:print(i,len(names),flush=True)
result='\n'.join(filter(bool,rows))+'\n'
expected=Path('data.sha256')
if expected.exists() and expected.read_text()!=result:
    print('Data failed verification',flush=True)
    sys.exit(1)
if not expected.exists():expected.write_text(result)
print('missing',rows.count(''))
sys.exit(int('' in rows))
