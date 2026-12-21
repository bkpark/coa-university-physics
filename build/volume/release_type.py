from pathlib import Path
from pypdf import PdfReader,PdfWriter
from pypdf.generic import NameObject as N,NumberObject as I,ArrayObject as A,DictionaryObject as D,DecodedStreamObject,TextStringObject as T
from pypdf._cmap import get_encoding
import re,json,hashlib
from sources import OUT as out
qa=out/'qa';f=qa/'with-cover.pdf'
w=PdfWriter(clone_from=f);root=w.root_object;tree=root['/StructTreeRoot'];cover=w.pages[0];sect=tree['/K']['/K'][0].get_object();assert sect.raw_get('/Pg')==cover.indirect_reference
def stream(p,s):
 st=DecodedStreamObject();st.set_data(s);p[N('/Contents')]=w._add_object(st.flate_encode())
cv=PdfReader(qa/'approved-cover-vector.pdf').pages[0];cover[N('/Resources')]=cv.raw_get('/Resources').clone(w)
s=cv.get_contents().get_data();textblocks=list(re.finditer(rb'(?ms)^BT\n.*?^ET\b',s));assert len(textblocks)==8
roles=['P','P','H1','H1','P','P','P','P'];tags=[];blocks=[];pos=0
for i,m in enumerate(textblocks):
 blocks.append(b'/Artifact BMC\n'+s[pos:m.start()]+b'\nEMC\n/'+roles[i].encode()+f' <</MCID {i}>> BDC\n'.encode()+m[0]+b'\nEMC\n');pos=m.end()
blocks.append(b'/Artifact BMC\n'+s[pos:]+b'\nEMC\n');stream(cover,b''.join(blocks));children=sect['/K'];children.clear()
def node(role,k):
 d=D({N('/Type'):N('/StructElem'),N('/S'):N('/'+role),N('/P'):sect.indirect_reference,N('/Pg'):cover.indirect_reference,N('/K'):k});ref=w._add_object(d);children.append(ref);return ref
parents=[None]*8
for ids in [(2,3),(4,),(0,),(1,),(5,),(6,),(7,)]:
 ref=node(roles[ids[0]],I(ids[0]) if len(ids)==1 else A(I(i) for i in ids))
 for i in ids:parents[i]=ref
nums=tree['/ParentTree']['/Nums'];arr=nums[nums[::2].index(cover['/StructParents'])*2+1].get_object();arr.clear();arr.extend(parents)
def enc(font,value):
 enc0,dt=get_encoding(font);rev={x:ord(k) for k,x in dt.items() if isinstance(k,str) and len(k)==1};return [rev[a] for a in value]
def hexs(codes):return b'<'+''.join('%04X'%i for i in codes).encode()+b'> Tj'
def width(font,codes):
 cid=font['/DescendantFonts'][0].get_object();it=iter(cid['/W']);ws={}
 for low in it:
  x=next(it)
  if isinstance(x,list):ws.update({low+i:y for i,y in enumerate(x)})
  else:
   n=next(it);ws.update({i:n for i in range(low,x+1)})
 return sum(ws.get(i,cid.get('/DW',1000)) for i in codes)/1000
fontref=w.pages[50]['/Resources']['/Font'].raw_get('/F11');font=fontref.get_object();assert 'ArialMT' in font['/BaseFont']
label='University Physics Volume 1 · Version 1.0 · ';codes=enc(font,label)
foot=re.compile(rb'BT\n/F\d+ 8 Tf\n1 0 0 -1 [\d.]+ 1034 Tm\n(?:[^\n]*\n){1,9}?ET\n/Artifact BMC\nBT\n/CoAFolio 8 Tf\n1 0 0 -1 ([\d.]+) 1034 Tm\n\(([^)]+)\) Tj\nET\nEMC')
stamp=b'002400580057004B00520055004C0051004A00030053005500480059004C0048005A';changes=[]
for ip,p in enumerate(w.pages,1):
 if '/Contents' not in p:continue
 s=p.get_contents().get_data()
 if ip==3:
  pat=rb'(/MCID 4 >>BDC\nBT\n/F5 14 Tf\n1 0 0 -1 .90625 333 Tm\n)(.*?)(\nET\nEMC)'
  s,k=re.subn(pat,lambda m:m[1]+hexs(enc(p['/Resources']['/Font']['/F5'],'College of Alameda Edition · Version 1.0'))+m[3],s,flags=re.S);assert k==1
 if stamp in s:
  hit=[m for m in foot.finditer(s) if stamp in m[0]];assert len(hit)==1,ip;m=hit[0];x=float(m[1])-8*width(font,codes);s=s[:m.start()]+b'/Artifact BMC\nBT\n/ReleaseArial 8 Tf\n'+f'1 0 0 -1 {x:.5f} 1034 Tm\n'.encode()+hexs(codes)+b'\n'+m[0].split(b'/CoAFolio 8 Tf',1)[1].join([b'/CoAFolio 8 Tf',b''])+s[m.end():];p['/Resources']['/Font'][N('/ReleaseArial')]=fontref;stream(p,s);changes.append(ip)
 elif ip==3:raise ValueError('title footer')
assert len(changes)==92
w.add_metadata({'/Title':'University Physics, Volume 1 — College of Alameda Edition, Version 1.0','/Author':'Samuel J. Ling; Jeff Sanny; William Moebs (original OpenStax textbook)','/Subject':'College of Alameda Edition, Version 1.0. Based on the OpenStax textbook published by OpenStax at Rice University.'})
target=qa/'normalized-before-figures.pdf'
with target.open('xb') as fp:w.write(fp)
(qa/'changed.json').write_text(json.dumps(changes));print('written',target,len(w.pages))