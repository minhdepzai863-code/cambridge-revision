"""Extract local question slices for metadata analysis. Output stays local and is not published."""
import argparse,json,re,collections
from pathlib import Path
import pypdfium2 as pdf
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('manifest',type=Path)
parser.add_argument('output',type=Path)
a=parser.parse_args()
groups=collections.defaultdict(list)
for q in json.loads(a.manifest.read_text(encoding='utf-8-sig')):
    if q.get('path'):groups[q['path']].append(q)
out={}
for path,items in groups.items():
    try:
        d=pdf.PdfDocument(path);cache={}
        for q in items:
            if q.get('autoCrop'):continue
            text=[]
            for i in range(q.get('pages',1)):
                n=q['page']+i-1
                if not 0<=n<len(d):break
                if n not in cache:
                    pg=d[n];cache[n]=(pg,pg.get_textpage())
                pg,t=cache[n]
                b=(q.get('pageCrops') or [])[i] if q.get('pageCrops') else q.get('crop') or [0,1000]
                h=pg.get_height()
                text.append(t.get_text_bounded(0,h*(1-b[1]/1000),pg.get_width(),h*(1-b[0]/1000)))
            raw=' '.join(text)
            # Remove common page furniture without stripping the question's command verbs.
            raw=re.sub(r'(?i)UCLES\s*20\d{2}|\b\d{4}/\d{1,2}/[A-Z]/[A-Z]/\d{2}\b|\[Turn over\]|BLANK PAGE',' ',raw)
            raw=re.sub(r'\.{3,}|_{3,}',' ',raw)
            if len(raw.strip())>=20:out[q['id']]=raw
        for pg,t in cache.values():t.close();pg.close()
        d.close()
    except Exception as e:print('Skipped unreadable source:',type(e).__name__)
a.output.write_text(json.dumps(out,ensure_ascii=False),encoding='utf-8')
print('Extracted local source slices:',len(out))
