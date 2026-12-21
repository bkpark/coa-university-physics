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
with (b/'bookends-tagged-with-locator.pdf').open('xb') as f:w.write(f)
