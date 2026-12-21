"""Render the four retained legacy chapter layouts from their exact pass inputs."""
import argparse
import concurrent.futures
import json
import os
from pathlib import Path
import shutil
import subprocess

from chapters import BUILD, populate


def render(chapter, spec, output):
    ch = f"ch{chapter:02}"
    work = output / ch
    root = work / "virtual-root"
    proof = work / "render"
    proof.mkdir(parents=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(lambda item: populate(item, root), spec["assets"]))
    env = dict(os.environ, COA_LEGACY_ROOT=str(root), COA_LEGACY_OUTPUT=str(proof))
    env["NODE_PATH"] = os.pathsep.join(filter(None, [str(BUILD / "node_modules"), env.get("NODE_PATH")]))
    with (work / "render.log").open("w", encoding="utf8") as log:
        subprocess.run(["node", str(BUILD / "chapters" / ch / "render-legacy.cjs"), str(chapter), spec["passName"]], env=env, check=True, stdout=log, stderr=subprocess.STDOUT)
    print(ch, spec["passName"], flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("chapters", type=int, nargs="+", choices=[6, 7, 8, 9])
    args = parser.parse_args()
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    specs = json.loads((BUILD / "legacy-capsules.json").read_bytes())
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        tasks = [pool.submit(render, n, specs[f"ch{n:02}"], output) for n in args.chapters]
        for task in tasks:
            task.result()
