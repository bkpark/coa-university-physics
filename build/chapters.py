"""Build selected normalized chapter inputs. The volume assembly is a separate stage."""
from pathlib import Path
import argparse
import base64
import concurrent.futures
import hashlib
import json
import os
import shutil
import subprocess
import sys
import urllib.request

from PIL import Image

BUILD = Path(__file__).resolve().parent
UPSTREAM = "https://raw.githubusercontent.com/openstax/osbooks-university-physics-bundle/db44eb99e9aa1d918fd8cf182f82ccdece9c7b11/media/"


SVG_SOURCES = json.loads((BUILD / "svg-sources.json").read_bytes())


def fetch_pinned(url):
    if not url.startswith(UPSTREAM):
        raise ValueError("Unexpected asset origin")
    with urllib.request.urlopen(url, timeout=90) as response:
        return response.read()


def populate(rec, directory):
    relative = Path(rec["path"])
    if relative.anchor or ".." in relative.parts:
        raise ValueError("Invalid resource path: " + str(relative))
    target = directory / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    if "placeholderSize" in rec:
        # The edition overlays this obsolete illustration later. Only its dimensions affect this step.
        Image.new("RGB", rec["placeholderSize"], "white").save(target)
        return
    if "url" in rec:
        data = fetch_pinned(rec["url"])
    else:
        data = (BUILD / rec["local"]).read_bytes()
        for dependency in SVG_SOURCES.get(rec["local"], []):
            image = fetch_pinned(dependency["url"])
            if hashlib.sha256(image).hexdigest() != dependency["sha256"]:
                raise ValueError("Unexpected SVG underlay")
            data = data.replace(dependency["marker"].encode(), base64.b64encode(image))
    if hashlib.sha256(data).hexdigest() != rec["sha256"]:
        raise ValueError("Unexpected bytes for " + rec["path"])
    target.write_bytes(data)


def render(ch, spec, output):
    output = output.resolve()
    source = output / ch / "source"
    shutil.copytree(BUILD / "chapters" / ch, source)
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(lambda rec: populate(rec, source), spec["modules"] + spec["media"]))
    env = dict(os.environ)
    env["NODE_PATH"] = os.pathsep.join(filter(None, [str(BUILD / "node_modules"), env.get("NODE_PATH")]))
    work = output / ch / "render"
    with (source.parent / "render.log").open("w", encoding="utf8") as log:
        subprocess.run(["node", str(source / "render.cjs"), str(work)], check=True, env=env, stdout=log, stderr=subprocess.STDOUT)
        subprocess.run([sys.executable, str(source / "finish.py"), str(work), str(source.parent / "chapter.pdf")], check=True, stdout=log, stderr=subprocess.STDOUT)
    print("Built", ch, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("chapters", type=int, nargs="+")
    parser.add_argument("--jobs", type=int, default=2)
    args = parser.parse_args()
    specs = json.loads((BUILD / "capsules.json").read_bytes())
    chapters = [f"ch{n:02}" for n in args.chapters]
    if any(ch not in specs for ch in chapters):
        parser.error("These chapter numbers require the legacy renderer")
    args.output.mkdir(parents=True, exist_ok=False)
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
        futures = {pool.submit(render, ch, specs[ch], args.output): ch for ch in chapters}
        failures = {}
        for future in concurrent.futures.as_completed(futures):
            chapter = futures[future]
            try:
                future.result()
            except Exception as exc:
                failures[chapter] = str(exc)
                print(chapter, exc, flush=True)
        if failures:
            raise SystemExit("Failed chapters: " + ", ".join(sorted(failures)))


if __name__ == "__main__":
    main()
