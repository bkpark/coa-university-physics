"""Private assembly refresh from the immutable, tagged Review 02. Run from checkout."""
from pathlib import Path
import re,json,hashlib,unicodedata,io,collections
from lxml import html
from PIL import Image,ImageOps
from reportlab.pdfgen import canvas
from reportlab.pdfbase.pdfmetrics import stringWidth
from pypdf import PdfReader,PdfWriter
from pypdf.generic import (NameObject as N,DictionaryObject as D,ArrayObject as A,NumberObject as I,FloatObject as F,TextStringObject as T,DecodedStreamObject,Fit)
import pypdfium2 as pdf
from sources import OUT as out
sdir=Path(__file__).resolve().parent;back=sdir.parent/'back-matter';qa=out/'qa';old=qa/'appendix-source-assembly.pdf';d=pdf.PdfDocument(old)
def dic(**kw):return D({N('/'+k):v for k,v in kw.items()})
def roman(v):
 out=''
 for n,k in [(10,'x'),(9,'ix'),(5,'v'),(4,'iv'),(1,'i')]:
  t,v=divmod(v,n);out+=t*k
 return out
def folio(i):return roman(i) if i<13 else str(i-12)
def norm(s):return ''.join(c for c in unicodedata.normalize('NFKD',s).casefold() if c.isalnum())
def lit(x):return '('+x.replace('\\','\\\\').replace('(','\\(').replace(')','\\)')+')'
r=PdfReader(old);nd=r.named_destinations;w=PdfWriter(clone_from=r)
rt=w.root_object['/StructTreeRoot'];body=rt['/K'];nums=rt['/ParentTree']['/Nums'];mp=dict(zip(nums[::2],nums[1::2]));nextkey=max(mp)+1
font=w._add_object(dic(Type=N('/Font'),Subtype=N('/Type1'),BaseFont=N('/Helvetica'),Encoding=N('/WinAnsiEncoding')))
def setstream(pg,data):
 st=DecodedStreamObject();st.set_data(data);pg[N('/Contents')]=w._add_object(st.flate_encode())
def append(pg,buf):
 setstream(pg,b'q\n'+pg.get_contents().get_data()+b'\nQ\n'+buf.encode('cp1252'))
def newtag(role,parent,pg=None,add=True):
 obj=dic(Type=N('/StructElem'),S=N('/'+role),P=parent.indirect_reference,K=A())
 ref=w._add_object(obj)
 if pg is not None:obj[N('/Pg')]=pg.indirect_reference
 if add:parent['/K'].append(ref)
 return obj
def mc(pg,node):
 arr=mp[pg['/StructParents']].get_object();i=len(arr);arr.append(node.indirect_reference)
 node['/K'].append(dic(Type=N('/MCR'),Pg=pg.indirect_reference,MCID=I(i)));return i
def mklink(pg,node,rect,dest=None,uri=None):
 global nextkey
 obj=dic(Type=N('/Annot'),Subtype=N('/Link'),Rect=A(F(v) for v in rect),Border=A([I(0),I(0),I(0)]),F=I(4),P=pg.indirect_reference,StructParent=I(nextkey))
 if uri:obj[N('/A')]=dic(S=N('/URI'),URI=T(uri))
 else:obj[N('/Dest')]=N(dest)
 rr=w._add_object(obj);pg.setdefault(N('/Annots'),A()).append(rr);mp[nextkey]=node.indirect_reference;nextkey+=1
 node['/K'].append(dic(Type=N('/OBJR'),Pg=pg.indirect_reference,Obj=rr))
def marktext(pg,node,x,y,st,sz=10,role='Span'):
 i=mc(pg,node)
 return f'q /{role} <</MCID {i}>> BDC 0.0902 0.302 0.4392 rg BT /CoAFolio {sz} Tf 1 0 0 1 {x:.3f} {y:.3f} Tm {lit(st)} Tj ET EMC Q\n'
blanks=[]
for i,pg in enumerate(w.pages,1):
 if '/Contents' not in pg or not pg.get_contents().get_data().strip():blanks.append(i);continue
 raw=pg.get_contents().get_data();m=re.search(rb'BT\s*/\w+\s+8 Tf\s+1 0 0 -1 ([0-9.]+) (1034(?:\.0+)?) Tm\s+<[0-9A-Fa-f]+> Tj(?:\s+[\d.]+ 0 Td <[0-9A-Fa-f]+> Tj)*\s+ET\s+Q\s+Q\s*$',raw)
 assert m,(i,raw[-180:])
 pg['/Resources']['/Font'][N('/CoAFolio')]=font
 repl=b'/Artifact BMC\nBT\n/CoAFolio 8 Tf\n1 0 0 -1 '+m[1]+b' '+m[2]+b' Tm\n('+folio(i).encode()+b') Tj\nET\nEMC\nQ\nQ\n';setstream(pg,raw[:m.start()]+repl)
assert blanks==[12,48,96,136,222,276,304,444,604,638,686],blanks
w.root_object[N('/PageLabels')]=dic(Nums=A([I(0),dic(S=N('/r')),I(12),dic(S=N('/D'))]))
# Screenshot corrections use image objects in their existing reserved rectangles.
def image(pg,name,path,crop=None):
 xo=pg['/Resources']['/XObject'][name]
 src=Image.open(path).convert('RGB')
 if crop:src=src.crop(crop)
 ow,oh=xo['/Width'],xo['/Height'];ratio=ow/oh
 width=max(src.width,round(src.height*ratio));height=round(width/ratio)
 pad=Image.new('RGB',(width,height),'white');pad.paste(src,((width-src.width)//2,(height-src.height)//2))
 import zlib
 xo._data=zlib.compress(pad.tobytes());xo[N('/Filter')]=N('/FlateDecode');xo[N('/Width')]=I(width);xo[N('/Height')]=I(height);xo[N('/ColorSpace')]=N('/DeviceRGB');xo[N('/BitsPerComponent')]=I(8)
 for k in ('/DecodeParms','/SMask','/Mask','/Decode'):xo.pop(N(k),None)
def figalt(pg,oldprefix,new):
 arr=mp[pg['/StructParents']].get_object();hit={}
 for a in arr:
  e=a.get_object()
  while isinstance(e,D) and '/S' in e:
   if str(e.get('/Alt','')).startswith(oldprefix):hit[e.indirect_reference.idnum]=e
   e=e.get('/P');e=e.get_object() if e is not None else None
 assert len(hit)==1,(oldprefix,list(hit));v=next(iter(hit.values()));v[N('/Alt')]=T(new)
def credit(pg,mid,rows):
 raw=pg.get_contents().get_data();start=raw.index(('/MCID '+str(mid)+' >>BDC').encode());end=raw.index(b'EMC',start);seg=raw[start:end];idx=0
 def sub(m):
  nonlocal idx
  row=rows[idx];idx+=1;size=float(m[1]);assert stringWidth(row,'Helvetica',size)<321,(row,size,stringWidth(row,'Helvetica',size))
  return b'BT\n/CoAFolio '+m[1]+b' Tf\n'+m[2]+b' Tm\n'+lit(row).encode('cp1252')+b' Tj\nET'
 seg=re.sub(rb'BT\s*/\w+ ([\d.]+) Tf\s+(1 0 0 -1 [\d.]+ [\d.]+) Tm.*?ET',sub,seg,flags=re.S)
 assert idx==len(rows),(mid,idx)
 setstream(pg,raw[:start]+seg+raw[end:])
credit2=['Simulation by PhET Interactive Simulations, University of Colorado','Boulder, licensed under CC BY 4.0 (https://phet.colorado.edu).']
for i,mid in [(235,7),(243,22),(252,25),(291,13),(406,32),(311,33)]:credit(w.pages[i-1],mid,credit2)
pg=w.pages[310];image(pg,'/X63',sdir/'energy-1.3.8-full.png')
figalt(pg,'Energy Skate Park','Energy Skate Park Intro screen. A skater is paused on the left side of a curved track; colored bars compare kinetic, potential, thermal, and total energy.')
a=next(a.get_object() for a in pg['/Annots'] if 'energy-skate-park' in str(a.get_object().get('/A',{}).get('/URI','')));mklink(pg,mp[a['/StructParent']].get_object(),(334.3846,365.9366,543.8441,503.6025),uri=str(a['/A']['/URI']))
pg=w.pages[457];image(pg,'/X95',sdir/'torque-historic-0.png',(62,18,229,188))
figalt(pg,'Model view from the Intro','Torque Intro model. A ladybug rides a rotating disk. Its green velocity arrow is tangential and its acceleration arrow points inward. A beetle stands beyond the disk and a brake touches the rim.')
credit(pg,21,credit2+['Cropped. Ladybug by lalolalo. Bug Buddy by valessiobrito.'])
# TOC uses the original tagged links and standard visual order. Extend the final rectangle for a wrapped entry.
toc=html.parse(str(back/'front/book.html'));labels={'/'+a.get('href')[1:]:a.text_content() for a in toc.xpath('//nav//a')}
sectiondata=json.loads((back/'section-targets.json').read_text());assert len(sectiondata)==99
fixed={z['key']:z for z in sectiondata if z['old']!=z['page']}
def outlines(ls):
 for item in ls:
  if isinstance(item,list):yield from outlines(item)
  else:yield item
bookmarks=list(outlines(r.outline))
for key,z in fixed.items():
 target=next(b for b in bookmarks if b.title==z['title'] and r.get_destination_page_number(b)+1==z['page'])
 w.root_object['/Dests'][N(key)]=A([w.pages[z['page']-1].indirect_reference,*target.dest_array[1:]])
index_start=len(w.pages)+1
tocmap=[];chapterpages=[]
for i in [2,3,4]:
 pg=w.pages[i-1];groups=collections.defaultdict(list)
 for a in pg['/Annots']:
  ann=a.get_object();groups[str(ann['/Dest'])].append(ann)
 paint=''
 for k,arr in groups.items():
  phy=fixed[k]['page'] if k in fixed else r.get_destination_page_number(nd[k])+1;title=labels[k]
  if k.startswith('/chapter-'):chapterpages.append(phy);continue
  val=folio(phy);a=arr[-1];x,b,x2,t=map(float,a['/Rect']);right=307 if x<310 else 575;fs=10;newx=right-stringWidth(val,'Helvetica',fs)
  assert newx-x2>=2,(i,k,newx-x2);node=mp[a['/StructParent']].get_object()
  paint+=marktext(pg,node,newx,b+2.5,val,fs);a['/Rect'][2]=F(right+0.8)
  tocmap.append([i,title,k,phy,val])
 if i==4:
  ans=mp[arr[-1]['/StructParent']].get_object();li=ans['/P'];lst=li['/P'];newli=newtag('LI',lst);node=newtag('Link',newli,pg);x,b,y=316.78,500.0,502.5
  paint+=marktext(pg,node,x,y,'Index');paint+=marktext(pg,node,575-stringWidth(folio(index_start),'Helvetica',10),y,folio(index_start))
  mklink(pg,node,(x,b,575.8,b+12),dest='/coa-index');tocmap.append([4,'Index','/coa-index',index_start,folio(index_start)])
 append(pg,paint)
assert len(chapterpages)==17 and all(i%2 and int(folio(i))%2 for i in chapterpages)
(qa/'toc-folios.json').write_text(json.dumps(tocmap,ensure_ascii=False,indent=1),encoding='utf8')

# Resolve relocated source terms against rendered text and original exercise destinations.
index=json.loads((back/'index-map.json').read_text(encoding='utf8')); rows=index['rows']
manual={'/m58304--term-00003':(236,'between them is called kinetic friction.'),'/m58304--term-00004':(237,'coefficient of static friction and N'),'/m58304--term-00005':(237,'coefficient of kinetic friction.'),'/m58306--term-00002':(253,'where C is the drag coefficient'),'/m58310--term-00003':(292,'referred to as just plain power'),'/m58719--term-00004':(298,'39. A bungee cord is essentially')}
for row in rows:
 if row['key'] in manual:
  pn,phrase=manual[row['key']];row.update(page=pn,method='checked source phrase',phrase=phrase)
 if row['key'] in nd:continue
 pn=row['page'];page=d[pn-1];tp=page.get_textpage();chars=[];indices=[]
 for j in range(tp.count_chars()):
  s=tp.get_text_range(j,1);v=norm(s)
  if v:chars.append(v);indices.extend([j]*len(v))
 flat=''.join(chars);needle=norm(row['term']);hits=[m.start() for m in re.finditer(re.escape(needle),flat)]
 assert hits,(pn,row['term'])
 if row.get('phrase'):
  ctx=norm(row['phrase']);offset=flat.find(ctx);assert offset>=0,(pn,ctx);idx=min(hits,key=lambda a:abs(a-(offset+max(ctx.find(needle),0))))
 else:
  before=row.get('contextBefore','');after=row.get('contextAfter','')
  import difflib
  def score(a):
   return (difflib.SequenceMatcher(None,before,flat[max(0,a-len(before)):a]).ratio() if before else 0)+(difflib.SequenceMatcher(None,after,flat[a+len(needle):a+len(needle)+len(after)]).ratio() if after else 0)
  idx=max(hits,key=score)
 box=tp.get_charbox(indices[idx]);top=min(792,box[3]+9)
 w.add_named_destination_array(T(row['key']),A([w.pages[pn-1].indirect_reference,N('/XYZ'),F(max(0,box[0]-4)),F(top),I(0)]))
 row.update(targetBox=box)
# Index entries follow source terms; definition-only copies in the glossary are not additional indexed body occurrences.
by=collections.defaultdict(list)
for row in rows:by[row['term'].casefold()].append(row)
groups=[]
for key in sorted(by,key=lambda s:norm(s)):
 rr=by[key];pages={}
 for row in sorted(rr,key=lambda q:q['page']):pages.setdefault(row['page'],row['key'])
 groups.append((rr[0]['term'],pages))
sec=newtag('Sect',body);rec=[];unit=[];buf=io.BytesIO();c=canvas.Canvas(buf,pagesize=(612,792),pageCompression=1);c.setTitle('Index')
page_no=index_start;col=0;y=0;first=True
def tx(role,x,y,s,sz=10,face='Helvetica',dest=None,kind='text'):
 id=len(unit);c._code.append(f'/{role} <</MCID {id}>> BDC')
 c.setFont(face,sz);c.setFillColorRGB(*((.09,.302,.439) if dest else (.12,.14,.16)));c.drawString(x,y,s);c._code.append('EMC')
 unit.append(dict(mcid=id,role=role,text=s,x=x,y=y,w=stringWidth(s,face,sz),sz=sz,dest=dest,kind=kind))
def pagebegin():
 global y,col
 col=0
 tx('H1' if page_no==index_start else 'P',43,738,'Index' if page_no==index_start else 'Index (continued)',22 if page_no==index_start else 14,'Helvetica-Bold')
 y=704
def pageend():
 c._code.append('/Artifact BMC');c.setFillColorRGB(.33,.33,.33);c.setFont('Helvetica',6);c.drawCentredString(306,16.5,'University Physics Volume 1  |  Index  |  '+folio(page_no));c._code.append('EMC')
 c.showPage();rec.append(unit.copy());unit.clear()
def advance():
 global col,y,page_no
 if col==0:col=1;y=704
 else:pageend();page_no+=1;pagebegin()
pagebegin();last=''
for term,pages in groups:
 initial=term[0].upper()
 label_lines=[];line=''
 for word in term.split():
  test=(line+' '+word).strip()
  if stringWidth(test,'Helvetica',10)>172 and line:label_lines.append(line);line=word
  else:line=test
 label_lines.append(line)
 need=len(label_lines)*15+(23 if initial!=last else 0)
 if y-need<46:advance()
 x=43+269*col
 if initial!=last:tx('H2',x,y-1,initial,14,'Helvetica-Bold');y-=23;last=initial
 for j,line in enumerate(label_lines):tx('Lbl',x+(8 if j else 0),y-j*15,line,kind='term' if not j else 'wrap')
 ss=[(folio(k),key) for k,key in pages.items()]
 total=sum(stringWidth(val,'Helvetica',10) for val,k in ss)+7*(len(ss)-1)
 px=x+249-total
 assert px>x+stringWidth(label_lines[-1],'Helvetica',10)+3
 for val,k in ss:
  tx('Link',px,y-(len(label_lines)-1)*15,val,dest=k);px+=stringWidth(val,'Helvetica',10)+7
 y-=len(label_lines)*15
pageend();c.save();buf.seek(0);indreader=PdfReader(buf)
for j,src in enumerate(indreader.pages):
 pg=w.add_page(src);arr=A();pg[N('/StructParents')]=I(nextkey);mp[nextkey]=arr;nextkey+=1;lst=None;li=None;lb=None
 for row in rec[j]:
  role=row['role']
  if role in ('H1','H2','P'):
   obj=newtag(role,sec,pg);lst=None
  else:
   if lst is None:lst=newtag('L',sec)
   if row['kind']=='term':li=newtag('LI',lst);obj=newtag('Lbl',li,pg);lb=newtag('LBody',li)
   elif row['kind']=='wrap':obj=li['/K'][0].get_object()
   else:obj=newtag('Link',lb,pg)
  mid=mc(pg,obj); assert mid==row['mcid']
  if row['dest']:mklink(pg,obj,(row['x']-1,row['y']-2,row['x']+row['w']+1,row['y']+row['sz']),dest=row['dest'])
w.add_named_destination_array(T('/coa-index'),A([w.pages[index_start-1].indirect_reference,N('/XYZ'),I(43),I(757),I(0)]));w.add_outline_item('Index',index_start-1,fit=Fit.xyz(43,757,0))
additions=w.root_object['/Names']['/Dests']['/Names']
for name,dst in zip(additions[::2],additions[1::2]):
 assert N(name) not in w.root_object['/Dests'];w.root_object['/Dests'][N(name)]=dst
assert set(w.root_object['/Names'])=={'/Dests'}
del w.root_object[N('/Names')]
nums.clear()
for k,v in sorted(mp.items()):nums.extend([I(k),v])
rt[N('/ParentTreeNextKey')]=I(nextkey)
(qa/'index-final-targets.json').write_text(json.dumps(dict(source=index['source'],rows=rows,groups=len(groups),occurrences=len(rows),duplicateOccurrencesCollapsed=len(rows)-sum(len(pp) for term,pp in groups),glossaryCopies=len(index['glossaryDefinitions']),index_pages=list(range(index_start,index_start+len(rec))),layout=rec),ensure_ascii=False,indent=1),encoding='utf8')
w.add_metadata({'/Title':'University Physics Volume 1 | College of Alameda | Private Assembly Review 08'})
target=qa/'answer-key-before-cover.pdf'
with target.open('wb') as fp:w.write(fp)
print('Wrote',len(w.pages),'pages. Index',len(rec),'pages,',len(groups),'terms;',nextkey,'next struct parent.',flush=True)
