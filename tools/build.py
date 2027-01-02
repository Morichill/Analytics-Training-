"""Make portable Electron distributions for Windows and Linux from verified binaries."""
import sys, hashlib, zipfile, tarfile, shutil, tempfile, subprocess, json, os
from pathlib import Path
version='45.8.2'
targets={
 'win32-x64':'995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3',
 'win32-arm64':'5d12016a128e277d8f765daccd6102ceae349f526b6f77879fb7b75fe8a55e94',
 'linux-x64':'fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3',
 'linux-arm64':'95495383472fad0dd0ad369db46ec53b59ec74b47ce44efc3f67011b8b31eecc'}
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
cache=Path('.cache');cache.mkdir(exist_ok=True)
dist=Path('dist');dist.mkdir(exist_ok=True)
root='Analytics-Studio'
def runtime(t):
 archive=cache/(t+'.zip')
 if not archive.exists() or sha(archive)!=targets[t]:
  src=f'https://github.com/electron/electron/releases/download/v{version}/electron-v{version}-{t}.zip'
  subprocess.run(['curl','-fLsS','--retry','4',src,'-o',str(archive)],check=True)
 if sha(archive)!=targets[t]:raise ValueError(t+' digest mismatch')
 return archive
def resources():
 files=set(Path(f) for f in subprocess.check_output(['git','ls-files','scope','atlas','petro-data'],text=True).splitlines())
 files.update(Path('scope',f) for f in Path('tools/data.txt').read_text().splitlines())
 files.update(Path(f) for f in 'index.html style.css app.js project-cli.cjs project-folder-state.cjs batch-summary.js batch-run-ui.js batch-transfer-ui.js batch-viewer.js project-methods.js project-replay.js project-units.js project-reference.js project-history.js project.js project-store.js project-ui.js camera-ui.js camera-epidote.js camera-natrolite.js camera-series.js lessons.js catalog.js detect.js physics.js crystal.js published.js spots.js rbs.js screened.js stopping.js ion.js ion-benchmarks.js ion-ui.js transport.js transport-ui.js theory.js measure.js measure-ui.js petro.js petro-ui.js sic.js sic-ui.js grains.js grain-peaks.js grains-data.js grains-ui.js tin.js tin-ui.js tiox-data.js tiox-profile.js tiox.js tiox-ui.js gan.js gan-ui.js rings.js tem-azimuth.js rings-data.js rings-ui.js tem-markers.js au-twin.js au-penta.js au-star-sample.js au-star-reference.js blind.js blind-data.js blind-ui.js NOTICE.txt'.split())
 missing=[str(p) for p in files if not p.is_file() or not p.stat().st_size]
 if missing:raise ValueError(f'{len(missing)} files missing: {missing[:5]}')
 for line in Path('data.sha256').read_text().splitlines():
  digest,name=line.split('  ')
  if sha(Path(name))!=digest:raise ValueError('Data mismatch '+name)
 manifest=json.loads(Path('petro-data/manifest.json').read_text(encoding='utf-8'))
 for entry in manifest['items']:
  path=Path('petro-data',entry['file'])
  if path not in files or sha(path)!=entry['sha256']:raise ValueError('Petrography data mismatch '+str(path))
 return sorted(files)
def package(t,files):
 windows=t.startswith('win')
 filename=dist/(root+'-'+t+('.zip' if windows else '.tar.gz'))
 with tempfile.TemporaryDirectory(dir=cache) as tmp:
  stage=Path(tmp)/root
  with zipfile.ZipFile(runtime(t)) as z:
   for item in z.infolist():
    if item.filename!='resources/default_app.asar':z.extract(item,stage)
  (stage/('electron.exe' if windows else 'electron')).rename(stage/(root+('.exe' if windows else '')))
  launcher='analytics-replay.cmd' if windows else 'analytics-replay'
  shutil.copyfile(Path('desktop',launcher),stage/launcher)
  app=stage/'resources/app'
  app.mkdir(parents=True,exist_ok=True)
  for f in ['main.cjs','replay.cjs','package.json','batch-main.cjs','batch-registry.cjs','batch-exchange.cjs','batch-preload.cjs','batch-worker.cjs']:shutil.copyfile(Path('desktop',f),app/f)
  for p in files:
   dest=app/'lab'/p
   dest.parent.mkdir(parents=True,exist_ok=True)
   try:os.link(p,dest)
   except OSError:shutil.copyfile(p,dest)
  if windows:
   with zipfile.ZipFile(filename,'w',zipfile.ZIP_DEFLATED,compresslevel=2) as z:
    for p in stage.rglob('*'):
     if p.is_file():z.write(p,p.relative_to(tmp).as_posix())
  else:
   def perms(i):
    i.mode=0o755 if i.isdir() or Path(i.name).name in (root,'chrome-sandbox','chrome_crashpad_handler',launcher) else 0o644
    return i
   with tarfile.open(filename,'w:gz',compresslevel=2,dereference=True) as tar:tar.add(stage,arcname=root,filter=perms)
 print(filename,filename.stat().st_size,flush=True)
files=resources()
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(2) as pool:
 list(pool.map(lambda target:package(target,files),sys.argv[1:] or targets))
(dist/'SHA256SUMS.txt').write_text(''.join(sha(f)+'  '+f.name+'\n' for f in sorted(dist.glob('Analytics-Studio-*'))))


