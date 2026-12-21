"""Compare every rendered page, navigation target and logical structure to the approved reference."""
import argparse
import hashlib
import json
from pathlib import Path
import pypdfium2 as pdfium
from pypdf import PdfReader
from pypdf.generic import IndirectObject, StreamObject

APPROVED = "8682633e5bbefea8b0e965ac6dce71656f758bbcea8ab2c15432fae87476ae75"


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def semantic(path):
    r = PdfReader(path)
    pages = {p.indirect_reference.idnum: i for i, p in enumerate(r.pages)}
    annotations = {}
    for i, p in enumerate(r.pages):
        for j, ref in enumerate(p.get("/Annots", [])):
            annotations[ref.idnum] = [i,j]

    def value(o):
        if isinstance(o, IndirectObject):
            if o.idnum in pages:
                return ["page", pages[o.idnum]]
            if o.idnum in annotations:
                return ["annotation", *annotations[o.idnum]]
            o = o.get_object()
        if isinstance(o, StreamObject):
            return ["stream", hashlib.sha256(o.get_data()).hexdigest()]
        if isinstance(o, dict):
            return {str(k): value(v) for k,v in sorted(o.items()) if k not in ("/P", "/Parent", "/M", "/CreationDate", "/ModDate")}
        if isinstance(o, list):
            return [value(v) for v in o]
        if isinstance(o, bytes):
            return o.hex()
        return str(o)

    dest = {k: [r.get_destination_page_number(d), value(d.dest_array[1:])] for k,d in r.named_destinations.items()}
    def outline(items):
        return [outline(o) if isinstance(o,list) else [o.title,r.get_destination_page_number(o),value(o.dest_array[1:])] for o in items]
    ann = [[value(ref.get_object()) for ref in p.get("/Annots",[])] for p in r.pages]
    tree = r.root_object["/StructTreeRoot"]
    identifiers = {}
    def enumerate_structure(o, route):
        ref = o
        o = o.get_object()
        if isinstance(o, list):
            for i, child in enumerate(o):
                enumerate_structure(child, route + (i,))
        elif isinstance(o, dict):
            if isinstance(ref, IndirectObject):
                identifiers[ref.idnum] = route
            if "/K" in o:
                enumerate_structure(o.raw_get("/K"), route + ("K",))
    enumerate_structure(tree.raw_get("/K"), ())
    def references(o):
        if isinstance(o, IndirectObject) and o.idnum in identifiers:
            return identifiers[o.idnum]
        o = o.get_object()
        if isinstance(o, list):
            return [references(child) for child in o]
        if isinstance(o, dict):
            return {str(k): references(v) for k,v in o.items()}
        return str(o)
    structural_links = {k: references(tree.raw_get(k)) for k in ["/ParentTree","/IDTree"]}
    struct = value(tree.raw_get("/K"))
    def measure(o):
        if isinstance(o,list):
            for item in o: yield from measure(item)
        elif isinstance(o,dict):
            if "/S" in o: yield o
            if "/K" in o: yield from measure(o["/K"])
    nodes = list(measure(struct))
    return dict(labels=r.page_labels, destinations=dest, bookmarks=outline(r.outline), annotations=ann,
                structure=struct, structuralLinks=structural_links, pageStructureKeys=[str(p.get("/StructParents", "")) for p in r.pages], language=str(r.root_object["/Lang"]), pageLayout=str(r.root_object["/PageLayout"]),
                mathAttachments=sum(len(n.get("/AF",[])) for n in nodes), altTexts=sum("/Alt" in n for n in nodes))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("reference", type=Path)
    p.add_argument("candidate", type=Path)
    p.add_argument("--report", type=Path, required=True)
    args = p.parse_args()
    assert digest(args.reference) == APPROVED, "Incorrect comparison reference"
    a, b = pdfium.PdfDocument(args.reference), pdfium.PdfDocument(args.candidate)
    assert len(a) == len(b) == 823
    differences = []
    for i in range(len(a)):
        x, y = a[i], b[i]
        try:
            if x.get_size()!=y.get_size() or x.render(scale=2).to_pil().tobytes()!=y.render(scale=2).to_pil().tobytes():
                differences.append(i+1)
        finally:
            x.close(); y.close()
    a.close(); b.close()
    print("144 dpi visual exceptions:", differences, flush=True)
    prior = semantic(args.reference)
    new = semantic(args.candidate)
    changes = [k for k in prior if prior[k]!=new[k]]
    inventory = json.loads((Path(__file__).resolve().parent / "back-matter/answer-inventory.json").read_bytes())
    expected = {"/"+entry["target"]: entry["name"] for entry in inventory}
    returned = [(a["/Dest"],a["/Contents"]) for page in new["annotations"][752:817] for a in page
                if a.get("/Dest") in expected and a.get("/Contents")==expected[a["/Dest"]]]
    assert returned==list(expected.items()) and len(returned)==1079
    def count_bookmarks(items):
        return sum(1 if len(x)==3 and isinstance(x[0],str) else count_bookmarks(x) for x in items)
    report = dict(pages=823, bookmarks=count_bookmarks(new["bookmarks"]), answerReturns=len(returned), dpi=144, visualDifferences=differences, semanticDifferences=changes,
                  referenceSHA256=APPROVED, builtSHA256=digest(args.candidate), namedDestinations=len(new["destinations"]),
                  annotations=sum(map(len,new["annotations"])), mathAttachments=new["mathAttachments"], altTexts=new["altTexts"])
    args.report.write_text(json.dumps(report,indent=2),encoding="utf8")
    print(json.dumps(report,indent=2))
    if differences or changes: raise SystemExit(1)


if __name__ == "__main__":
    main()
