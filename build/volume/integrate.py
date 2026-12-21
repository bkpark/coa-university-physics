"""Assemble existing rendered pages; change only navigation, structure namespaces and folios."""
import re,sys
from collections import Counter
from reportlab.pdfbase.pdfmetrics import stringWidth
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject,Fit,BooleanObject
from sources import *
from tags import *
FOOT=b'q\n0 0 2550 3300 re\nW* n\nq\n3.125 0 0 3.125 0 0 cm\n'
def footer(w,p,src,number,font):
    data=src.get_contents().get_data();before,mark,tail=data.rpartition(FOOT)
    assert mark and len(tail)<2000
    match=re.fullmatch(br'(.*?)(BT\n.*?ET)\nQ\nQ\n?',tail,re.S);assert match
    pre,old=match.groups()
    assert b'/MCID' not in tail and b' Do' not in old and b'BDC' not in old and b'EMC' not in old
    anchors=re.findall(br'1 0 0 -1 [\d.]+ ([\d.]+) Tm',old)
    assert anchors and all(1010<float(y)<1050 for y in anchors),anchors
    label=f'University Physics Volume 1  |  Local review  |  {number}'
    x=(816-stringWidth(label,'Helvetica',8))/2
    new=f'/Artifact BMC\nBT\n/CoAReviewF 8 Tf\n1 0 0 -1 {x:.3f} {anchors[-1].decode()} Tm\n({label}) Tj\nET\nEMC\nQ\nQ\n'.encode()
    out=DecodedStreamObject();out.set_data(before+mark+pre+new)
    p[N('/Contents')]=w._add_object(out.flate_encode())
    p['/Resources']['/Font'][N('/CoAReviewF')]=font
def outlines(w,r,indices,start):
    count=0
    def add(items,parent=None):
        nonlocal count
        previous=None
        for item in items:
            if isinstance(item,list):
                if previous is not None:add(item,previous)
                continue
            i=r.get_destination_page_number(item);previous=None
            if i not in indices:continue
            name=str(item.title).strip()
            # Chromium repeats some heading text verbatim in bookmarks.
            if len(name)%2==0 and name[:len(name)//2]==name[len(name)//2:]:name=name[:len(name)//2]
            if name=='University PhysicsVolume 1':name='University Physics Volume 1'
            ds=item.dest_array;previous=w.add_outline_item(name,start+i-indices.start,parent=parent,fit=Fit(str(ds[1]),tuple(ds[2:])),is_open=False)
            count+=1
    add(r.outline);return count
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    target=OUT/BOOK
    if target.exists():raise FileExistsError(target)
    w=PdfWriter();w.pdf_header='%PDF-2.0';tags=Tags(w)
    root=w.root_object;root[N('/Dests')]=D();root[N('/Lang')]=T('en')
    root[N('/PageLayout')]=N('/TwoPageRight')
    root[N('/MarkInfo')]=dictionary(Marked=BooleanObject(True))
    root[N('/ViewerPreferences')]=dictionary(DisplayDocTitle=BooleanObject(True))
    font=w._add_object(dictionary(Type=N('/Font'),Subtype=N('/Type1'),BaseFont=N('/Helvetica')))
    web=read(Path(__file__).with_name('web-to-volume.json'))
    audit=[];needed=set();names=root['/Dests'];all_links=Counter()
    for part,path,r,indices in segments():
        print('Assembling',part,flush=True)
        if part.startswith('ch') and len(w.pages)%2:
            w.add_blank_page(612,792)
            w.set_page_label(len(w.pages)-1,len(w.pages)-1,prefix='Blank verso')
        start=len(w.pages);pages={};ann={};counts=Counter()
        for i in indices:
            src=r.pages[i];out=w.add_page(src,excluded_keys=['/Annots','/StructParents'])
            pages[src.indirect_reference.idnum]=out.indirect_reference
            # Printed chapter folios and all page painting are preserved exactly.
            if '/Annots' in src:
                collection=A();out[N('/Annots')]=collection
                for src_ref in src['/Annots']:
                    source=src_ref.get_object();obj=D()
                    for k in source:
                        if k not in ('/P','/StructParent'):obj[k]=source.raw_get(k).clone(w)
                    if '/P' in source:obj[N('/P')]=out.indirect_reference
                    if '/Dest' in obj:needed.add(str(obj['/Dest']));counts['internal']+=1
                    elif obj['/A']['/S']=='/GoToR':
                        act=obj['/A'];assert str(act['/F'])=='../../chapter-14-sizing-001/university-physics-volume-1-preview.pdf'
                        dest=act['/D'];assert isinstance(dest,N)
                        obj.pop('/A');obj[N('/Dest')]=dest;needed.add(str(dest));counts['converted']+=1
                    elif obj['/A'].get('/S')=='/URI' and str(obj['/A']['/URI']) in web:
                        dest=N(web[str(obj['/A']['/URI'])]);obj.pop('/A');obj[N('/Dest')]=dest;needed.add(str(dest));counts['webToVolume']+=1
                    else:assert obj['/A']['/S']=='/URI';counts['uri']+=1
                    ref=w._add_object(obj);ann[src_ref.idnum]=ref;collection.append(ref)
        for key,v in r.named_destinations.items():
            idx=r.get_destination_page_number(v)
            if idx in indices:
                assert key not in names,(part,key)
                name=N(key);names[name]=A([pages[r.pages[idx].indirect_reference.idnum],*v.dest_array[1:]])
        w.set_page_label(start,len(w.pages)-1,style="/D",prefix=(part+"-"),start=indices.start+1)
        info=tags.add(part,r,pages,ann);all_links.update(counts)
        audit.append(dict(part=part,path=part,source_first=indices.start+1,source_last=indices.stop,
                          first=start+1,last=len(w.pages),links=dict(counts),bookmarks=outlines(w,r,indices,start),tags=info))
    assert not (needed-set(names)),needed-set(names)
    tags.finish();w.add_metadata({'/Title':'University Physics Volume 1 | CoA integrated review candidate','/Author':'OpenStax | Rice University','/Subject':'Unpublished local review candidate'})
    with target.open('xb') as f:w.write(f)
    save(OUT/'assembly.json',dict(parts=audit,pages=len(w.pages),destinations=len(names),links=dict(all_links),tagged_descriptions=len(tags.alts),sha256=sha(target)))
    print('Wrote',target,len(w.pages),len(names),all_links,flush=True)
if __name__=='__main__':main()
