"""Apply the three approved illustration overrides to the exact normalized edition input."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, EncodedStreamObject, NameObject, NumberObject, TextStringObject

ROOT = Path(__file__).resolve().parent


def verify(data, expected):
    if sha256(data).hexdigest() != expected:
        raise ValueError("Input or output does not match the recorded digest")


def apply(writer, record):
    page = writer.pages[record["physical"] - 1]
    stream = page.get_contents().get_data()
    verify(stream, record["inputContentSHA256"])
    for change in reversed(record["changes"]):
        start = change["start"]
        end = start + change["length"]
        verify(stream[start:end], change["beforeSHA256"])
        stream = stream[:start] + change["replacement"].encode("ascii") + stream[end:]
    verify(stream, record["outputContentSHA256"])
    contents = DecodedStreamObject()
    contents.set_data(stream)
    page.replace_contents(contents.flate_encode())

    path = ROOT / record["art"]
    data = path.read_bytes()
    verify(data, record["assetSHA256"])
    ref = page["/Resources"]["/XObject"].raw_get(record["imageResource"])
    verify(ref.get_object()._data, record["previousImageStreamSHA256"])
    with Image.open(path) as image:
        if image.mode != "RGB":
            raise ValueError("Expected RGB image")
        if image.format == "JPEG":
            obj = EncodedStreamObject()
            obj._data = data
            obj[NameObject("/Filter")] = NameObject("/DCTDecode")
        else:
            obj = DecodedStreamObject()
            obj.set_data(image.tobytes())
            obj = obj.flate_encode()
        for key, value in {"/Width": image.width, "/Height": image.height, "/BitsPerComponent": 8}.items():
            obj[NameObject(key)] = NumberObject(value)
    for key, value in {"/Type": "/XObject", "/Subtype": "/Image", "/ColorSpace": "/DeviceRGB"}.items():
        obj[NameObject(key)] = NameObject(value)
    writer._replace_object(ref.idnum, obj)
    nums = writer.root_object["/StructTreeRoot"]["/ParentTree"]["/Nums"]
    children = nums[list(nums[::2]).index(page["/StructParents"]) * 2 + 1].get_object()
    figure = children[record["figureMCID"]].get_object()
    if figure["/S"] != "/Figure":
        raise ValueError("Unexpected structure for figure " + record["figure"])
    figure[NameObject("/Alt")] = TextStringObject(record["alt"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input_pdf", type=Path)
    parser.add_argument("--output", type=Path, help="Write a fresh derivative; omit to check all overrides in memory.")
    args = parser.parse_args()
    manifest = json.loads((ROOT / "overrides.json").read_bytes())
    verify(args.input_pdf.read_bytes(), manifest["normalizedEditionInputSHA256"])
    writer = PdfWriter(clone_from=args.input_pdf)
    for record in manifest["figures"]:
        apply(writer, record)
        print("Verified figure", record["figure"])
    if args.output:
        with args.output.open("xb") as output:
            writer.write(output)


if __name__ == "__main__":
    main()
