"""Typeset front matter, appendix tables and compact answer key independently."""
import argparse
import concurrent.futures
import json
import os
from pathlib import Path
import subprocess
import sys
from chapters import BUILD, populate


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    source = BUILD / "back-matter"
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(lambda rec: populate(rec, output / "virtual-root"), json.loads((source / "resources.json").read_bytes())))
    for part in ["front", "appendices", "answers"]:
        dst = output / part
        dst.mkdir()
        env = dict(os.environ, COA_SOURCE_VECTOR_BUILD=str(output / "virtual-root"), COA_BOOKEND_OUTPUT=str(dst))
        env["NODE_PATH"] = os.pathsep.join(filter(None, [str(BUILD / "node_modules"), env.get("NODE_PATH")]))
        with (dst / "build.log").open("w", encoding="utf8") as log:
            subprocess.run(["node", str(source / part / "render.cjs"), "scientific-spacing-bookends-01"], env=env, stdout=log, stderr=subprocess.STDOUT, check=True)
            subprocess.run([sys.executable, str(source / part / "finish.py"), str(dst)], stdout=log, stderr=subprocess.STDOUT, check=True)
        print(part, flush=True)


if __name__ == "__main__":
    main()
