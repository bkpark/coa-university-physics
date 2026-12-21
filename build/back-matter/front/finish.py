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
with (b/'bookends-tagged-with-locator.pdf').open('xb') as f:w.write(f)
