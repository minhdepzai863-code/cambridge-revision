"""Extract candidate metadata from locally supplied paired PDFs; reject ambiguous source layouts."""
import argparse, collections, hashlib, json, re
from pathlib import Path
import pypdfium2 as pdf

RULES = {'9702': '8.4 diffraction grating|lines per\n8.1 stationary wave|standing wave|antinode|node at\n8.2 diffraction|diffract\n8.3 interference|fringe|double.slit|coherent\n7.3 doppler|observed frequency\n7.5 polari[sz]\n7.4 electromagnetic spectrum|ultraviolet|infra.red|microwave\n7.2 longitudinal|transverse|rarefaction\n7.1 wavelength|oscilloscope|wavefront|phase difference|amplitude|sound wave|intensity of\n11.2 quark|lepton|baryon|meson|hadron|antiparticle|neutrino\n11.1 nucleon|nucleus|nuclei|alpha.particle|α.particle|isotope|radioactive\n10.3 potential divider|thermistor|light.dependent|potentiometer\n10.2 kirchhoff\n9.3 resistivity|resistance of (a|the) wire|ohm.s law\n9.1 drift|charge carrier|coulomb\n10.1 circuit|resistor|internal resistance\n9.2 potential difference|electromotive force\n6.1 young.s modulus|strain|stress|elastic limit\n6.2 spring|extension|hooke|elastic potential\n4.1 moment of|torque|couple|pivot|hinge|fulcrum\n4.3 pressure|density|upthrust\n4.2 equilibrium|coplanar\n3.3 collision|collide|explosion\n3.2 terminal|air resistance|drag force\n3.1 momentum|newton|resultant force|impulse\n5.3 efficiency|power output|power of|useful power\n5.2 gravitational potential energy\n5.1 kinetic energy|work done|conservation of energy\n1.3 uncertainty|precision|accuracy|systematic|random error|significant figures\n1.4 vector|scalar\n1.2 base unit|s\\.?i\\.? unit|homogeneous\n2.1 accelerat|velocity|free fall|projectile|speed.time|displacement.time', '9618': '19.2 recurs\n18.1 artificial intelligence|neural network|machine learning|expert system\n17.1 digital certificate|public key|private key|asymmetric\n15.2 karnaugh|boolean algebra\n15.1 parallel processing|virtual machine|pipelining\n14.2 packet switching|circuit switching\n14.1 protocol\n13.3 floating.point|mantissa\n13.2 serial file|random access file\n20.1 class diagram|inheritance|polymorphism|object.oriented\n20.2 exception handling\n10.4 linked list|stack|queue|abstract data type\n10.3 openfile|closefile|readfile|writefile|text file\n10.2 array\n11.3 procedure|parameter|byref|byval\n12.3 test data|black.box|white.box\n12.1 development life cycle|waterfall\n9.2 algorithm|flowchart|pseudocode|trace table\n8.3 select .*from|sql|data definition language\n8.2 dbms\n8.1 database|primary key|foreign key\n4.2 assembly|accumulator\n4.3 bitwise|bit shift\n4.1 register|fetch.execute|interrupt|arithmetic logic\n3.2 logic gate|logic circuit|truth table\n5.2 compiler|interpreter|translator\n5.1 operating system\n6.2 validation|verification|parity|checksum\n6.1 malware|phishing|firewall|hacking\n7.1 copyright|ethic|licen[cs]e\n2.1 network|router|internet|topology|ethernet\n1.3 compression|run.length\n1.2 bitmap|resolution|pixel|sampling\n1.1 binary|hexadecimal|two.s complement|denary\n3.1 sensor|printer|storage device', '9701': '37.4 proton nmr\n37.3 carbon.13\n37.1 thin.layer\n34.4 amino acid\n34.2 phenylamine|azo dye\n33.3 acyl chloride\n32.2 phenol\n30.1 benzene|arene\n28.5 stability constant\n28.1 transition element|transition metal\n26.1 rate equation|order of reaction\n25.1 buffer solution\n24.2 electrode potential|electrochemical cell\n24.1 electrolysis\n23.4 gibbs\n23.3 entropy\n23.1 lattice energy|born.haber\n22.1 infrared\n22.2 mass spectrum|mass spectrometry\n13.4 isomer\n20.1 addition polymer\n18.2 ester\n17.1 aldehyde|ketone\n16.1 alcohol\n15.1 halogenoalkane\n14.2 alkene\n14.1 alkane\n11.2 halogen\n10.1 group 2\n9.1 period 3\n8.2 activation energy\n8.1 rate of reaction\n7.1 equilibrium\n6.1 oxidation number|oxidation state|redox\n5.1 enthalpy\n4.1 ideal gas\n3.6 hydrogen bond|intermolecular\n3.4 covalent bond\n2.2 avogadro\n1.4 ionisation energy\n1.3 orbital|electronic configuration\n1.2 isotope', '9709': '1.6 binomial|coefficient|progression|geometric|arithmetic\n1.4 radians?|arc length|sector\n1.8 integrat|volume|area of the shaded|rotation\n1.7 stationary|gradient|tangent|normal\n1.2 function|inverse|domain|range|transformation\n1.5 sin|cos|tan\\b\n1.1 quadratic|square\n1.3 coordinates|perpendicular|circle'}

def suggest(p,text):
    allowed=set(p.get('topics',[]))
    matches=[]
    for line in RULES.get(p['subject'],'').splitlines():
        code,pattern=line.split(' ',1)
        if code in allowed:
            hits=re.findall(pattern,text,re.I)
            if hits:matches.append((len(hits),code))
    matches.sort(reverse=True)
    return matches[0][1] if matches and (len(matches)==1 or matches[0][0]>matches[1][0]) else ''

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def read_pages(path,legacy=False):
    doc=pdf.PdfDocument(path)
    out=[]
    for p in doc:
        t=p.get_textpage()
        raw=''.join(chr(pdf.raw.FPDFText_GetUnicode(t.raw,i)) for i in range(t.count_chars()))
        def box(i):
            return t.get_charbox(i)
        nums=[]
        for m in re.finditer(r'(?<![\w.\d])([1-9]\d?)(?![\w.\d])',raw):
            try:
                x,y,x2,y2=box(m.start(1))
                if 33<x<62 and 40<y<p.get_height()-40:
                    nums.append((int(m[1]),round(1000*(1-y2/p.get_height())),m.start()))
            except ValueError: pass
        # Mark scheme labels and right-column marks (read spatially, independently of PDF text order).
        labels=[]; marks=[]
        for m in re.finditer(r'(?m)^\s*(\d{1,2}(?:\s*\([a-zivx]+\))*)\s*(?=\r?$|\s)',raw):
            try:
                x,y,_,_=box(m.start(1))
                if 55<x<116 and 40<y<p.get_height()-40:
                    labels.append((int(re.match(r'\d+',m[1])[0]),round(y),m[1]))
            except ValueError: pass
        for m in re.finditer(r'(?<![\w.])([1-9]\d?)(?![\w.])',raw):
            try:
                x,y,_,_=box(m.start(1))
                if abs(x-(556 if p.get_width()>700 else p.get_width()*.90))<14 and 40<y<p.get_height()-40:
                    marks.append((int(m[1]),round(y)))
            except ValueError: pass
        # Bracketed QP marks; retain location rather than relying on text extraction order.
        brackets=[]
        for m in re.finditer(r'\[\s*(\d{1,2})\s*\]',raw):
            try:
                x,y,_,y2=box(m.start())
                if abs(box(m.end()-1)[2]-(p.get_width()-50))<7 or legacy and abs(box(m.end()-1)[2]-(p.get_width()-77))<7:
                    brackets.append((int(m[1]),round(1000*(1-y2/p.get_height()))))
            except ValueError: pass
        out.append(dict(raw=raw,nums=nums,labels=labels,marks=marks,brackets=brackets))
        t.close();p.close()
    doc.close()
    return out

def demand(t):
    words=len(re.findall(r'\b[a-zA-Z]{2,}\b',t))
    values=len(re.findall(r'\d+(?:\.\d+)?',t))
    cues=len(re.findall(r'\b(?:ratio|percentage|resultant|change|difference|compare|statements?|both|total|equilibrium|maximum|minimum|deduce|calculate|estimate|uncertainty|twice|halved|doubled)\b',t,re.I))
    return min(99,round(min(words,100)*.43+min(10,values)*2.6+min(4,cues)*7))

def scheme_tables(path, totals_only=False):
    # Lined mark schemes may align marks to separate table cells rather than text baselines.
    import pdfplumber
    totals=collections.Counter(); pages={}; current=None
    with pdfplumber.open(path) as doc:
        for page_number,page in enumerate(doc.pages,1):
            for table in page.extract_tables():
                header=next((i for i,row in enumerate(table) if any((c or '').strip()=='Question' for c in row) and any((c or '').strip()=='Marks' for c in row)),None)
                if header is None:continue
                row=table[header]
                qcol=row.index('Question'); mcol=row.index('Marks')
                for row in table[header+1:]:
                    labels=[(c or '').strip() for c in row[max(0,qcol-1):qcol+1]]
                    label=next((x for x in labels if re.fullmatch(r'\d{1,2}(?:\s*\([a-zivx]+\))*(?:\s*\d\.)?',x)),None)
                    if label:current=int(re.match(r'\d+',label)[0])
                    nums=[]
                    for c in row[max(0,mcol-1):mcol+1]:
                        if not c:continue
                        for token in c.strip().splitlines():
                            token=token.strip()
                            if re.fullmatch(r'\d{1,2}',token):nums.append(int(token))
                            elif not totals_only and re.fullmatch(r'[ABCM]\d{1,2}',token):nums.append(int(token[1:]))
                    if current and nums:
                        totals[current]+=sum(nums);pages.setdefault(current,page_number)
    return totals,pages

def legacy_science_scheme(path):
    # Older science schemes place B1/C1/A1/M1 marks in a fixed right-hand column.
    totals=collections.Counter(); pages={}; current=None
    doc=pdf.PdfDocument(path)
    for page_number,page in enumerate(doc,1):
        if page_number==1:page.close();continue
        t=page.get_textpage()
        raw=''.join(chr(pdf.raw.FPDFText_GetUnicode(t.raw,j)) for j in range(t.count_chars()))
        labels=[]
        for m in re.finditer(r'(?m)^[ \t]*(\d{1,2})(?=[ \t(])',raw):
            x,y,_,_=t.get_charbox(m.start(1))
            if 40<x<62:labels.append((int(m[1]),y))
        for m in re.finditer(r'(?<![\w(])([ABCM]\s?(\d{1,2}))(?![\w)])',raw):
            x,y,_,_=t.get_charbox(m.start())
            if 495<x<515:
                n=next((q for q,yy in sorted(labels,key=lambda r:r[1]) if yy+5>=y),current)
                if n:
                    totals[n]+=int(m[2]);pages.setdefault(n,page_number)
        if labels:current=min(labels,key=lambda r:r[1])[0]
        t.close();page.close()
    doc.close()
    return totals,pages

def scan(p):
    qp,ms=read_pages(p['qp'],p['year']<2013),read_pages(p['ms'])
    if p['subject'] in ('9709','9231') and p['year']>=2020:
        reference=p['subject']+'/'+p['paper']
        session={'s':'May/June','w':'October/November','m':'February/March'}[p['series']]+' '+str(p['year'])
        if any(reference not in pages[0]['raw'] or session.lower() not in pages[0]['raw'].lower() for pages in (qp,ms)):
            raise ValueError('paper cover identity does not match catalogue')
    mc=p['subject'] in ('9700','9701','9702') and p['paper'][0]=='1'
    key={}; ms_pages={}; ms_marks=collections.Counter()
    for page,data in enumerate(ms,1):
        if page==1: continue
        if mc:
            for line in data['raw'].splitlines():
                if re.fullmatch(r'\s*(?:\d{1,2}\s+[ABCD]\s*(?:1\s*)?){1,2}',line):
                    for n,k in re.findall(r'(\d{1,2})\s+([ABCD])',line):
                        n=int(n)
                        if n in key and key[n]!=k: raise ValueError('conflicting keys')
                        key[n]=k;ms_pages[n]=page
        elif page>=3:
            labels=sorted(data['labels'],key=lambda r:-r[1])
            for n,y,label in labels:
                if n>30: continue
                # Only accept rows with marks aligned to the question label.
                amounts=[m for m,my in data['marks'] if abs(my-y)<=5]
                if len(amounts)==1:
                    ms_pages.setdefault(n,page);ms_marks[n]+=amounts[0]
    if mc:
        if set(key)!=set(range(1,41)): raise ValueError('missing keys')
        expected=40
    else:
        if not ms_marks or sum(ms_marks.values())!=p['max'] or set(ms_marks)!=set(range(1,max(ms_marks)+1)):
            ms_marks,ms_pages=scheme_tables(p['ms'], totals_only=p['subject'] in ('9709','9231'))
        if p['subject'] in ('9700','9701','9702') and p['year']<2017 and sum(ms_marks.values())!=p['max']:
            ms_marks,ms_pages=legacy_science_scheme(p['ms'])
        if not ms_marks or sum(ms_marks.values())!=p['max'] or set(ms_marks)!=set(range(1,max(ms_marks)+1)): raise ValueError('scheme marks do not reconcile')
        expected=max(ms_marks)
    start=[]
    for page,data in enumerate(qp,1):
        if page==1: continue
        for n,y,pos in sorted(data['nums'],key=lambda r:r[1]):
            if n==len(start)+1 and n<=expected:
                start.append((page,y,pos))
    if len(start)!=expected:raise ValueError('question boundaries missing')
    rows=[]
    for i,(page,y,pos) in enumerate(start):
        n=i+1
        if i+1<len(start): ep,ey,epos=start[i+1]
        else: ep,ey,epos=len(qp),950,0
        if mc:
            if ep!=page and i+1<len(start): ep,ey=page,950
            if i+1==len(start):ep,ey=page,950
            bottom=ey-8
            if bottom-y<25:raise ValueError('invalid MCQ crop')
            text=qp[page-1]['raw'][pos:epos] if ep==page and epos>pos else qp[page-1]['raw'][pos:]
            rows.append(dict(page=page,schemePage=ms_pages[n],max=1,correctOption=key[n],pages=1,crop=[max(0,y-9),bottom],demand=demand(text),topic=suggest(p,text)))
        else:
            # Limit the final question to the page containing its last mark.
            selected=[]
            for j in range(page,ep+1):
                for m,by in qp[j-1]['brackets']:
                    if (j>page or by>=y) and (j<ep or by<ey):selected.append((j,m,by))
            if sum(m for j,m,by in selected)!=ms_marks[n]:raise ValueError('question marks disagree with scheme')
            last=selected[-1][0] if selected else page
            if last<page:raise ValueError('invalid last page')
            bounds=[]
            for j in range(page,last+1):
                top=max(0,y-8) if j==page else 0
                bottom=ey-8 if j==ep and i+1<len(start) else 950
                if bottom-top<15:raise ValueError('invalid written crop')
                bounds.append([top,bottom])
            text=' '.join(qp[j-1]['raw'][pos if j==page else 0:epos if j==ep and i+1<len(start) else None] for j in range(page,last+1))
            rows.append(dict(page=page,schemePage=ms_pages[n],max=ms_marks[n],pages=len(bounds),pageCrops=bounds,topic=suggest(p,text)))
    if sum(q['max'] for q in rows)!=p['max']:raise ValueError('total mismatch')
    return dict(questionSha256=digest(p['qp']),schemeSha256=digest(p['ms']),questionPages=len(qp),schemePages=len(ms),questions=rows)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest',type=Path,help='JSON array with subject, year, paper, series, max, qp and ms file paths')
    parser.add_argument('output',type=Path)
    parser.add_argument('--strict',action='store_true',help='Exit unsuccessfully if any supplied pair is rejected')
    args=parser.parse_args()
    result={}; reasons=collections.Counter(); rejected={}; seen=set()
    for p in json.loads(args.manifest.read_text(encoding='utf-8-sig')):
        ident=f"{p['subject']}_{p['series']}{p['year']%100:02d}_{p['paper']}"
        if ident in seen:raise ValueError('Duplicate manifest entry '+ident)
        seen.add(ident)
        try:result[ident]=scan(p)
        except Exception as e:reasons[(p['subject'],str(e))]+=1;rejected[ident]=str(e)
    args.output.write_text(json.dumps(dict(papers=result,rejected=rejected),separators=(',',':')),encoding='utf-8')
    print('accepted',len(result),'questions',sum(len(r['questions']) for r in result.values()),'rejected',len(rejected))
    for k,v in reasons.items():print(k,v)
    if args.strict and rejected:raise SystemExit(1)
if __name__=='__main__':main()




