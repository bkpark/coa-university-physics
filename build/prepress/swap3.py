from pathlib import Path
import json,re,sys
from pypdf import PdfReader,PdfWriter
from pypdf.generic import DecodedStreamObject,NameObject,ArrayObject,FloatObject
def read(p):return json.loads(Path(p).read_bytes())
def marks(doc,i):
 pgid=doc.pages[i].indirect_reference.idnum;out=[]
 def walk(o,page=None,roles=()):
  o=o.get_object()
  if isinstance(o,int):
   if page==pgid:out.append((o,roles))
  elif isinstance(o,list):
   for c in o:walk(c,page,roles)
  elif isinstance(o,dict):
   if '/Pg' in o:page=o.raw_get('/Pg').idnum
   if '/S' in o:roles=roles+(str(o['/S']),)
   if '/K' in o:walk(o.raw_get('/K'),page,roles)
   elif '/MCID' in o:walk(o['/MCID'],page,roles)
 walk(doc.root_object['/StructTreeRoot']);return out
if __name__=='__main__':
 n=int(sys.argv[1]); baseline=Path(sys.argv[2]); trial=Path(sys.argv[3]); r=PdfReader(baseline);s=PdfReader(trial)
 w=PdfWriter(clone_from=r);rows=read(sys.argv[4])['rows']
 for i in {f['page']-1 for f in rows if f['swap']}:
  old,new=marks(r,i),marks(s,i)
  if i==3:
   new=[v for v in new if v[0]==0]+[v for v in new if v[0]!=0]
  assert [tuple(x for x in v if x!='/NonStruct') for _,v in old]==[tuple(x for x in v if x!='/NonStruct') for _,v in new]
  ids={b:a for (a,_),(b,_) in zip(old,new,strict=True)}
  import pypdfium2 as pdf
  from pypdfium2 import raw
  from collections import defaultdict
  def text_by_id(path):
   doc=pdf.PdfDocument(path);pg=doc[i];txt=pg.get_textpage();vals=defaultdict(str)
   for k in range(txt.count_chars()):
    obj=raw.FPDFText_GetTextObject(txt,k)
    if obj:
     char=chr(raw.FPDFText_GetUnicode(txt,k))
     if not char.isspace():vals[raw.FPDFPageObj_GetMarkedContentID(obj)]+=char
   return vals
  prior=text_by_id(baseline);freshtext=text_by_id(trial)
  assert all(prior[v]==freshtext[k] for k,v in ids.items()),[k for k,v in ids.items() if prior[v]!=freshtext[k]]
  page=w.pages[i];fresh=s.pages[i];scale=float(re.search(br"cm\s+q\s+([.0-9]+) 0 0",fresh.get_contents().get_data())[1])/3.125;stream=DecodedStreamObject()
  raw=fresh.get_contents().get_data()
  lines=raw.splitlines(keepends=True)
  for pos,before,after in read(Path(__file__).with_name('ch03-placement.json')).get(str(i+1),[]):
   assert lines[pos].rstrip(b'\r\n')==before.encode()
   lines[pos]=lines[pos].replace(before.encode(),after.encode())
  raw=b''.join(lines)
  data=re.sub(br'(/MCID\s+)(\d+)',lambda m:m[1]+str(ids[int(m[2])]).encode(),raw);stream.set_data(data)
  page[NameObject('/Contents')]=w._add_object(stream.flate_encode());page[NameObject('/Resources')]=fresh.raw_get('/Resources').clone(w)
  # Legacy link targets were repaired after Chromium rendering. Preserve these actions;
  # translate only hit areas physically over the two shifted elements.
  for ref in page.get('/Annots',[]):
   ann=ref.get_object();x0,y0,x1,y1=map(float,ann['/Rect']);cx=(x0+x1)/2;cy=792-(y0+y1)/2
   for f in [f for f in rows if f['swap'] and f['page']==i+1]:
    for key,dx in zip(('art','caption'),f['dx']):
     x,y,b,h=[v*scale for v in f[key]];x+=44.25;y+=36.75;dx*=scale
     if x<=cx<=x+b and y<=cy<=y+h:
      assert x0>=x-1 and x1<=x+b+1
      ann[NameObject('/Rect')]=ArrayObject([FloatObject(v) for v in (x0+dx,y0,x1+dx,y1)])
 with Path(sys.argv[5]).open('xb') as file:w.write(file)
 print(n,'preserved source tag tree, MCIDs and navigation',flush=True)

