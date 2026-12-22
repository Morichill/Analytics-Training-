"""Build offline phrase tables from local Argos en_ru/en_zh 1.9 archives."""
import html,json,re,zipfile,sys
from pathlib import Path
import ctranslate2,sentencepiece
def norm(s):return ' '.join(s.split())
phrases=set()
def extract(s):
    s=re.sub(r'<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>','',s,flags=re.S|re.I)
    for v in re.split('<[^>]+>',s):
        v=norm(html.unescape(v))
        if re.search('[a-zA-Z]{3}',v) and len(v)<3500 and not re.search(r'[{}_$]|\.(?:png|svg|jpg|js|mp4)\b|https?://|^[.#]',v):
            phrases.add(v)
for m in ['SEM','XRD','TEM','LFM','FIB','SPM','EDS','APT']:
    src=Path('scope',m+'_simulator.html').read_text(encoding='utf8')
    extract(src)
    for f in re.findall(r'src="(js/[^"]+\.js)"',src):
        if not re.search('simulator|instruction|steps',f):continue
        for line in Path('scope',f).read_text(encoding='utf8').splitlines():
            if line.strip().startswith('//'):continue
            for match in re.finditer(r'''(["'`])((?:\\.|(?!\1).)+?)\1''',line):
                s=match[2].replace("\\'","'").replace('\\"','"')
                if ' ' in s or re.fullmatch('[A-Z][a-z]+',s):
                    for part in re.split(r'\$\{.*?\}',s):extract(part)
for rows in json.loads(Path('catalog.js').read_text(encoding='utf8').split('=',1)[1]).values():
    for row in rows:
        for k in ('title','cap'):phrases.add(norm(row[k]))
for lang in sys.argv[1:] or ['ru','zh']:
    root=Path('.cache','translate-en_'+lang+'-1_9')
    if not root.exists():
        with zipfile.ZipFile('.cache/'+lang+'.model') as z:z.extractall('.cache')
    sp=sentencepiece.SentencePieceProcessor(model_file=str(root/'sentencepiece.model'))
    model=ctranslate2.Translator(str(root/'model'),compute_type='int8',intra_threads=4)
    texts=sorted(phrases,key=len)
    print(lang,len(texts),flush=True)
    table={}
    for i in range(0,len(texts),48):
        batch=texts[i:i+48]
        chunks=[(s,p) for s in batch for p in re.split(r'(?<=[.!?])\s+(?=[A-Z(])',s) if p]
        tokens=[sp.encode(p,out_type=str) for s,p in chunks]
        output=model.translate_batch(tokens,beam_size=1,max_batch_size=640,batch_type='tokens',max_input_length=1024,max_decoding_length=700)
        for (s,p),r in zip(chunks,output):
            value=sp.decode(r.hypotheses[0])
            if len(value)>max(100,len(p)*4):value=p
            table[s]=(table.get(s,'')+' '+value).strip()
        if i%480==0:print(lang,i,flush=True)
    Path('scope/locale-'+lang+'.js').write_text('window.'+lang+'Text='+json.dumps(table,ensure_ascii=False,indent=1),encoding='utf8')

