import hashlib,json,re,sys
from collections import Counter
from pathlib import Path
from urllib.parse import unquote,urlparse
from lxml import html
from pypdf import PdfReader,PdfWriter
from pypdf.generic import ArrayObject,DictionaryObject,NameObject
from pypdfium2 import PdfDocument,raw
d=Path(sys.argv[1]); inp=json.loads((d/'input.json').read_text(encoding='utf-8')); report=json.loads((d/'pass213-render.json').read_text(encoding='utf-8'))
assert len(report['pageHeights'])==54 and not report['spill'] and not report['errorMath'] and report['rendered']==report['math'] and report['textAndOrderIdentical']
assert report['exercises']==inp['exercises']
assert [int(y) for x,y in report['exercises'] if y.isdecimal()]==list(range(1,119))
assert report['images']==len(inp['images'])
src=html.fromstring((d/'chapter.html').read_bytes()).get_element_by_id('chapter-9')
origin=PdfReader(d/'pass213.pdf'); locator=PdfReader(d/'pass213-locations.pdf')
assert len(origin.pages)==54
out=PdfWriter(clone_from=origin); root=out.root_object
assert bool(root['/MarkInfo']['/Marked']) and '/ParentTree' in root['/StructTreeRoot'] and all('/StructParents' in p for p in out.pages)
key=lambda s: unquote(str(s)).lstrip('/')
baked=root['/Dests'].get_object() if '/Dests' in root else DictionaryObject()
root[NameObject('/Dests')]=baked
for n,x in locator.named_destinations.items():
 i=locator.get_destination_page_number(x)
 assert 0<=i<54,(n,i)
 baked[NameObject('/'+key(n))]=ArrayObject([out.pages[i].indirect_reference,*x.dest_array[1:]])
lookup={key(k) for k in baked}
mandatory=set(inp['incoming'])|set(src.xpath('.//figure[@id]/@id | .//*[@class="exercise"][@id]/@id | .//*[@class="equation"][@id]/@id'))|{x['anchor'] for x in inp['images']}|{'fig-ch09-p37'}
assert mandatory<=lookup, sorted(mandatory-lookup)
seen=set()
def walk(s):
 if hasattr(s,'idnum'):
  if s.idnum in seen:return
  seen.add(s.idnum);s=s.get_object()
 if isinstance(s,list):
  for o in s:yield from walk(o)
 if isinstance(s,dict):
  yield s
  if '/K' in s:yield from walk(s.raw_get('/K'))
struct=list(walk(root['/StructTreeRoot']))
tags=Counter(str(x.get('/S')) for x in struct if x.get('/S'))
normalize=lambda s:' '.join(str(s).split())
expectedAlt=[normalize(a) for a in src.xpath('.//img/@alt')]
actualAlt=[normalize(x['/Alt']) for x in struct if '/Alt' in x and str(x.get('/S'))=='/Figure']
assert actualAlt==expectedAlt,(len(actualAlt),len(expectedAlt),Counter(actualAlt)-Counter(expectedAlt),Counter(expectedAlt)-Counter(actualAlt))
assert tags['/Link']>0 and tags['/H1']>0 and tags['/L']>0 and tags['/Table']>0,tags
internal=[];external=[]
for i,p in enumerate(out.pages,1):
 for a in p.get('/Annots',[]):
  a=a.get_object()
  if str(a.get('/Subtype'))!='/Link':continue
  if '/Dest' in a: 
   k=key(a['/Dest']);assert k in lookup,(i,k);internal.append((i,k));continue
  act=a['/A']; assert str(act['/S'])=='/URI',(i,act)
  u=str(act['/URI']);assert urlparse(u).scheme in ['https','http'] and 'volume-reference.invalid' not in u,(i,u)
  external.append((i,u))
expectedInternal={key(x[1:]) for x in inp['links'] if x.startswith('#')}-{ 'm58617' }
neededWeb={x for x in inp['links'] if not x.startswith('#')}|{'https://openstax.org/books/university-physics-volume-1/pages/d-astronomical-data'}
assert set(k for i,k in internal)==expectedInternal|{'fig-ch09-p37'},(expectedInternal^set(k for i,k in internal))
assert {u for i,u in external}==neededWeb,(external,neededWeb)
assert (47,'fig-ch09-p37') in internal
out.add_metadata({'/Title':'Chapter 9: Linear Momentum and Collisions | University Physics Volume 1 | CoA layout review','/Subject':'Standalone tagged review proof; not a release'})
final=d/'Chapter-09-Layout-Review-Proof-Tagged.pdf'
if not final.exists():
 with final.open('xb') as f:out.write(f)
readback=PdfReader(final);assert len(readback.pages)==54 and readback.outline and '/StructTreeRoot' in readback.trailer['/Root']
doc=PdfDocument(final)
for i in range(54):
 t=doc[i].get_textpage().get_text_bounded().strip()
 assert re.search(r'Chapter\s+9\s+[^\d\r\n]*'+str(i+1)+r'\s*$',t),(i+1,repr(t[-100:]))
for i,mark in [(0,'Linear Momentum and Collisions'),(1,'9.1 Linear Momentum'),(36,'we defined it so that it would'),(37,'9.7 Rocket Propulsion'),(41,'Chapter Review'),(46,'Figure 9.P37'),(52,'Challenge Problems'),(53,'118.')]:
 assert mark.casefold() in normalize(doc[i].get_textpage().get_text_bounded()).casefold(),(i+1,mark)
for nm in ('fig-ch09-p37','m58324--fs-id1167132416295'):
 z=raw.FPDF_GetNamedDestByName(doc.raw,nm.encode());assert z and raw.FPDFDest_GetDestPageIndex(doc.raw,z)==(46 if 'fig' in nm else 53)
with PdfDocument(d/'pass213.pdf') as a:
 for i in range(54):
  assert a[i].render(scale=.8).to_pil().tobytes()==doc[i].render(scale=.8).to_pil().tobytes(),i
summary=dict(path=str(final),pages=54,numbered_problems=118,total_exercises=len(inp['exercises']),vector_equations=report['math'],named_destinations=len(lookup),internal_links=len(internal),external_links=len(external),image_alt=len(actualAlt),tag_counts=tags,sha256=hashlib.sha256(final.read_bytes()).hexdigest())
(d/'pass213-standalone-qa.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
print(json.dumps(summary,indent=2))