from pathlib import Path
import hashlib,sys,tarfile,zipfile,json
expected={n:h for h,n in (line.split('  ') for line in Path('data.sha256').read_text().splitlines())}
manifest=Path('petro-data/manifest.json')
expected.update(('petro-data/'+entry['file'],entry['sha256']) for entry in json.loads(manifest.read_text(encoding='utf-8'))['items'])
expected[manifest.as_posix()]=hashlib.sha256(manifest.read_bytes()).hexdigest()
dist=Path('dist')
for p in sorted(dist.glob('Analytics-Studio-*')):
 windows=p.suffix=='.zip'
 arm='arm64' in p.name
 count=0
 exe=False
 with (zipfile.ZipFile(p) if windows else tarfile.open(p,'r|gz')) as archive:
  for item in (archive.infolist() if windows else archive):
   name=item.filename if windows else item.name
   if (item.is_dir() if windows else item.isdir()):continue
   with (archive.open(item) if windows else archive.extractfile(item)) as f:
    if name=='Analytics-Studio/Analytics-Studio'+('.exe' if windows else ''):
     buf=f.read(4096)
     if windows:
      offset=int.from_bytes(buf[60:64],'little')
      assert buf[offset:offset+4]==b'PE\x00\x00'
      assert int.from_bytes(buf[offset+4:offset+6],'little')==(0xaa64 if arm else 0x8664)
     else:
      assert buf[:4]==b'\x7fELF' and (item.mode & 0o111)==0o111
      assert int.from_bytes(buf[18:20],'little')==(183 if arm else 62)
     exe=True
    rel=name.removeprefix('Analytics-Studio/resources/app/lab/')
    if rel in expected:
     assert hashlib.sha256(f.read()).hexdigest()==expected[rel],name
     count+=1
    if rel=='NOTICE.txt':assert f.read()==Path('NOTICE.txt').read_bytes()
 assert exe and count==len(expected)
 print('verified',p,count,flush=True)
