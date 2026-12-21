from pathlib import Path
from pypdf import PdfReader, PdfWriter
import json
from bookend_math import repair_math
import sys
b=Path(sys.argv[1])
r=PdfReader(b/'university-physics-volume-1-preview.pdf'); w=PdfWriter(clone_from=r)
records=json.loads((b/'math.json').read_bytes());from xml.etree import ElementTree
empty={str(v['key']) for v in records if not ''.join(ElementTree.fromstring(v['xml']).itertext()).strip()}
assert empty=={'8587','8737','8761'},empty
repair_math(w,[v for v in records if str(v['key']) not in empty])
# Chromium aggregates both sets of column headers. Restrict each data cell to its own row group.
from pypdf.generic import NameObject as N,ArrayObject as A,TextStringObject as T
def walk(node):
    node=node.get_object()
    if isinstance(node,list):
        for child in node: yield from walk(child)
    elif isinstance(node,dict):
        if '/S' in node: yield node
        if '/K' in node: yield from walk(node['/K'])
dpage=w.pages[22].indirect_reference.idnum
tables=[v for v in walk(w.root_object['/StructTreeRoot']['/K']) if v.get('/S')=='/Table' and any('/Pg' in t and t.raw_get('/Pg').idnum==dpage for t in walk(v))]
assert len(tables)==1
rows=[e for e in walk(tables[0]) if e.get('/S')=='/TR'];assert len(rows)==20
for j,row in enumerate(rows):
    cells=[e for e in walk(row) if e.get('/S') in ['/TD','/TH']]
    if j in (0,11):
        assert all(c.get('/S')=='/TH' for c in cells)
        ids=[c['/ID'] for c in cells];assert len(ids)==(5 if j==0 else 4)
    else:
        assert len(cells)==len(ids)
        for cell,head in zip(cells,ids):
            attrs=[a for a in cell['/A'] if '/Headers' in a]
            assert len(attrs)==1 and head in attrs[0]['/Headers']
            attrs[0][N('/Headers')]=A([T(head)])
# Preserve entry bookmarks beneath their chapter and category. Give the short printed links full accessible names.
from pypdf.generic import Fit,TreeObject
rows=json.loads((Path(__file__).resolve().parents[1]/'answer-inventory.json').read_bytes())
lookup={'/'+z['target']:z for z in rows}
def siblings(first):
    item=first
    while item:
        yield item
        item=item.get('/Next')
        if item:item=item.get_object()
answer_root=w.root_object['/Outlines']['/Last']; assert 'Answer Key' in answer_root['/Title']
parents={}
for chapter in siblings(answer_root['/First']):
    for cat in siblings(chapter['/First']):
        parent=TreeObject(cat);ref=cat.indirect_reference;w._replace_object(ref,parent)
        title=cat['/Title'];h=len(title)//2
        title=title[:h] if title[:h]==title[h:] else title
        parents[chapter['/Title'].split()[-1],title]=ref
tree=w.root_object['/StructTreeRoot']['/ParentTree']
def number_tree(obj):
    if '/Nums' in obj:yield from zip(obj['/Nums'][::2],obj['/Nums'][1::2])
    for ch in obj.get('/Kids',[]):yield from number_tree(ch.get_object())
links=dict(number_tree(tree));seen=[]
for i,pg in enumerate(w.pages):
    if i<29:continue
    for ref in pg.get('/Annots',[]):
        a=ref.get_object();key=str(a.get('/Dest'))
        if key not in lookup:continue
        z=lookup[key];title=z['oldLabel'];parent=parents[z['chapter'],z['category']];bounds=a['/Rect']
        w.add_outline_item(title,i,parent=parent,fit=Fit.xyz(bounds[0],bounds[3]+4,0),is_open=False)
        a[N('/Contents')]=T(z['name']);link=links[a['/StructParent']].get_object();assert link['/S']=='/Link';link[N('/Alt')]=T(z['name']);seen.append(z['target'])
assert seen==[z['target'] for z in rows]

with (b/'bookends-tagged-with-locator.pdf').open('xb') as f:w.write(f)
