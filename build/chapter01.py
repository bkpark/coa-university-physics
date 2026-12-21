"""Build the first chapter from its editable layout and pinned upstream images."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import urllib.request

ROOT = Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    source = args.output / "source"
    shutil.copytree(ROOT / "chapters/ch01", source)
    for rec in json.loads((ROOT / "chapter-01-media.json").read_text()):
        url = rec["url"]
        assert url.startswith("https://raw.githubusercontent.com/openstax/osbooks-university-physics-bundle/db44eb99e9aa1d918fd8cf182f82ccdece9c7b11/media/")
        with urllib.request.urlopen(url, timeout=45) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != rec["sha256"]:
            raise ValueError("Pinned media differs: " + rec["path"])
        target = source / rec["path"]
        target.parent.mkdir(exist_ok=True, parents=True)
        target.write_bytes(data)
    work = args.output / "render"
    env = os.environ.copy()
    # Node resolves Playwright from the build checkout even when output is external.
    modules = str(ROOT / "node_modules")
    env["NODE_PATH"] = os.pathsep.join(filter(None, [modules, env.get("NODE_PATH")]))
    subprocess.run(["node", str(source / "render.cjs"), str(work)], check=True, env=env)
    subprocess.run([sys.executable, str(source / "finish.py"), str(work), str(args.output / "chapter-01.pdf")], check=True)


if __name__ == "__main__":
    main()
