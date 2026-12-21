"""Fetch pinned public Windows tools and check the licensed fonts available to this build."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import urllib.request
import zipfile

BUILD = Path(__file__).resolve().parent


def fingerprint(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tools", type=Path)
    args = parser.parse_args()
    args.tools.mkdir(parents=True, exist_ok=True)
    manifest = json.loads((BUILD / "assembly-source-manifest.json").read_bytes())
    fonts = Path(os.environ["WINDIR"]) / "Fonts"
    different = [f["file"] for f in manifest["systemFontInventory"]
                 if not (fonts / f["file"]).is_file() or fingerprint(fonts / f["file"]) != f["sha256"]]
    if different:
        print("Font inventory differs from the verified host:", ", ".join(different))
    for spec, key in [("node-win64.json", "sha256"), ("browser-win64.json", "archiveSHA256")]:
        pin = json.loads((BUILD / spec).read_bytes())
        url = pin["url"]
        dest = args.tools / url.rsplit("/", 1)[-1]
        if not dest.exists():
            with urllib.request.urlopen(url, timeout=180) as response, dest.open("xb") as output:
                shutil.copyfileobj(response, output)
        if fingerprint(dest) != pin[key]:
            raise ValueError("Archive checksum mismatch: " + dest.name)
        with zipfile.ZipFile(dest) as archive:
            for item in archive.namelist():
                if Path(item).anchor or ".." in Path(item).parts:
                    raise ValueError("Unexpected archive path")
            archive.extractall(args.tools)
        print("Verified", dest.name)


if __name__ == "__main__":
    main()
