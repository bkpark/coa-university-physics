"""Install the approved art on three size-matched, blank staging images."""
import json
import sys
from hashlib import sha256
from pathlib import Path
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, NameObject
from sources import OUT

FIGURES = Path(__file__).resolve().parents[2] / "source" / "figures"
sys.path.insert(0, str(FIGURES))
from apply_overrides import apply

# The RGB placeholders are generated from dimensions alone at the chapter-render stage.
PLACEHOLDERS = {
    "12.1": "5aacea509f29b018bbd4110e1bbba495f5121aaaec4ab3bfdca83e51f837849c",
    "13.33": "217685bd136555805b8e98a0c907f86b75609f13a28491e26b4e8828b6e7626d",
    "15.24": "5fe3e4c2147151322be2e19fe21da3f116d90917828a487b700586a3e4699d56",
}
writer = PdfWriter(clone_from=OUT / "qa" / "normalized-before-figures.pdf")
for record in json.loads((FIGURES / "overrides.json").read_bytes())["figures"]:
    page = writer.pages[record["physical"] - 1]
    stream = page.get_contents().get_data()
    if record["figure"] == "15.24" and sha256(stream).hexdigest() != record["inputContentSHA256"]:
        # Chrome assigned two adjacent, unrelated XObjects different local names
        # after receiving a blank JPEG. Restore the names in both operators and
        # resources. The complete normalized content stream is checked by apply().
        names = page["/Resources"]["/XObject"]
        assert set(names) == {"/X122", "/X124", "/X125"}
        for old, new in [("/X124", "/X123"), ("/X125", "/X124")]:
            names[NameObject(new)] = names.raw_get(old)
            del names[NameObject(old)]
            assert stream.count(old.encode() + b" Do") == 1
            stream = stream.replace(old.encode() + b" Do", new.encode() + b" Do")
        obj = DecodedStreamObject()
        obj.set_data(stream)
        page.replace_contents(obj.flate_encode())
    apply(writer, dict(record, previousImageStreamSHA256=PLACEHOLDERS[record["figure"]]))
target = OUT / "University-Physics-Volume-1-College-of-Alameda-Edition-v1.0.pdf"
with target.open("xb") as result:
    writer.write(result)
print(target, len(writer.pages))
