"""Locate reviewed inputs on ZEE and reject unexpected source files or versions."""
import hashlib,json,os
from pathlib import Path
from pypdf import PdfReader
OUT=Path(os.environ['COA_ASSEMBLY_OUTPUT']).resolve()
BOOK='qa/appendix-source-assembly.pdf'
def read(p):return json.loads(p.read_text(encoding='utf8'))
def save(p,x):p.write_text(json.dumps(x,indent=2,ensure_ascii=False),encoding='utf8')
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def segments():
    manifest=read(OUT/'segments.json')
    for rec in manifest:
        path=Path(rec['path'])
        assert sha(path)==rec['sha256']
        r=PdfReader(path)
        assert rec['source_last']<=len(r.pages)
        yield rec['part'],path,r,range(rec['source_first']-1,rec['source_last'])
