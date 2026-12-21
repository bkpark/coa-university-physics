"""Finish a chapter PDF with its own destinations and links back to the accepted volume."""
import os,sys
from lxml import html
from pypdf import PdfReader,PdfWriter
from pypdf.generic import ArrayObject,DictionaryObject,NameObject,TextStringObject
import json, hashlib
from pathlib import Path
def read(p):return json.loads(p.read_bytes())
def save(p,value):p.write_text(json.dumps(value,indent=2),encoding='utf8')
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def folder(n):return Path(sys.argv[3])
RUN=Path(__file__).resolve().parent

def headnodes(ref):
    while ref:
        item=ref.get_object();yield item
        if item.get('/First'):yield from headnodes(item['/First'])
        ref=item.get('/Next')
def alt(obj,seen):
    if hasattr(obj,'idnum'):
        if obj.idnum in seen:return
        seen.add(obj.idnum);obj=obj.get_object()
    if isinstance(obj,list):
        for item in obj:yield from alt(item,seen)
    elif isinstance(obj,dict):
        if '/Alt' in obj:yield str(obj['/Alt'])
        if '/K' in obj:yield from alt(obj['/K'],seen)
def finish(n,stem):
    d=folder(n);s=read(d/'input.json');report=read(d/(stem+'-render.json'));all_dest=read(RUN/'volume-destinations.json')
    for dest in report['introContents']:
        if '#'+dest not in s['links']:s['links'].append('#'+dest)
        if dest not in s['incoming']:s['incoming'].append(dest)
    c=html.fromstring((d/'chapter-reopened.html').read_bytes()).get_element_by_id(f'chapter-{n}')
    r=PdfReader(d/(stem+'.pdf'));loc=PdfReader(d/(stem+'-locations.pdf'));w=PdfWriter(clone_from=r)
    assert len(r.pages)==len(report['pageHeights']),(len(r.pages),len(report['pageHeights']))
    assert report['textAndOrderIdentical'] and report['rendered']==report['math']==s['math']+(1 if n==6 and stem=='pass40' else 0) and not report['errorMath'] and not report['spill'], report['spill']
    assert [e for e in report['exercises'] if e[0]]==s['exercises']
    assert report['images']==len(s['images'])+len(c.xpath('.//img[@data-review-preview]'))
    keys={'/'+k for k in s['incoming']}|{'/'+e.get('id') for e in c.xpath('.//figure[@id] | .//*[@class="exercise"][@id] | .//*[@class="equation"][@id]')}
    # Keep a deep link to the exact image even for art placed directly in an exercise.
    keys|={'/'+i['anchor'] for i in s['images']}
    root=w.root_object
    if '/Dests' not in root:root[NameObject('/Dests')]=DictionaryObject()
    for k in sorted(keys):
        v=loc.named_destinations[k];i=loc.get_destination_page_number(v);assert 0<=i<len(w.pages)
        root['/Dests'][NameObject(k)]=ArrayObject([w.pages[i].indirect_reference,*v.dest_array[1:]])
    native=set();remote=set();web=set()
    for p in w.pages:
        for ref in p.get('/Annots',[]):
            ann=ref.get_object()
            if '/Dest' in ann:
                k=str(ann['/Dest']);assert k in root['/Dests'];native.add(k[1:]);continue
            act=ann['/A'];uri=str(act['/URI'])
            if uri.startswith('https://volume-reference.invalid/'):
                k=uri.rsplit('/',1)[1];assert k in all_dest,k;remote.add(k)
                ann[NameObject('/A')]=DictionaryObject({NameObject('/S'):NameObject('/GoToR'),NameObject('/F'):TextStringObject('../../chapter-14-sizing-001/university-physics-volume-1-preview.pdf'),NameObject('/D'):NameObject('/'+k)})
            else:web.add(uri)
    if n == 6 and stem in ('pass39','pass40'):
        for key in ('chapter-6-fig-p30','chapter-6-fig-p45'):
            assert key in native, key
            if '#'+key not in s['links']: s['links'].append('#'+key)
    assert {u[1:] for u in s['links'] if u.startswith('#')}==native|remote,(native|remote)^set(u[1:] for u in s['links'] if u.startswith('#'))
    assert {u for u in s['links'] if not u.startswith('#')}==web
    headings=[' '.join(e.text_content().split()) for e in c.xpath('.//h1|.//h2|.//h3|.//h4|.//h5|.//h6')]
    nodes=list(headnodes(root['/Outlines']['/First']))
    assert len(nodes)==len(headings),(len(nodes),len(headings))
    for node,h in zip(nodes,headings):
        # Some generated headings contain drawn math that is absent from Chrome's outline text.
        node[NameObject('/Title')]=TextStringObject(h)
    actual=[v.split() for v in alt(root['/StructTreeRoot'],set())]
    previews=[v.split() for v in c.xpath('.//img[@data-review-preview]/@alt')]
    original=[v.split() for v in c.xpath('.//img[not(@data-review-preview)]/@alt')]
    assert actual==[v.split() for v in report['renderAlt']]
    assert [x for x in actual if x not in previews]==original
    assert all(actual.count(x)==1 for x in previews)
    w.add_metadata({'/Title':s['title']+' | University Physics Volume 1 | CoA two-column proof'})
    target=d/f'Chapter-{n:02}-two-column-{stem}.pdf'
    with target.open('xb') as f:w.write(f)
    check=PdfReader(target);assert keys<=check.named_destinations.keys() and len(check.pages)==len(r.pages)
    save(d/(stem+'-navigation.json'),dict(pdf=target.name,sha256=sha(target),pages=len(r.pages),named=len(check.named_destinations),source_links=len(s['links']),bookmarks=len(headings),external_volume=sorted(remote),alt=len(s['images'])))
    print(n,'checked numbering, links, outlines and descriptions',target.name)
if __name__=='__main__':finish(int(sys.argv[1]),sys.argv[2])
