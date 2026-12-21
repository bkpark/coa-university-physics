"""Restore historical chapter tags/links and apply only approved outside-caption placements."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from chapters import BUILD

P = BUILD / "prepress"


def prepare(n, work, dest):
    dest.mkdir(parents=True, exist_ok=False)
    source = BUILD / "chapters" / f"ch{n:02}"
    env = dict(os.environ, COA_ORIGINAL_LAYOUT="1")
    env["NODE_PATH"] = os.pathsep.join(filter(None, [str(BUILD / "node_modules"), env.get("NODE_PATH")]))
    proof = work / "render"
    inside = dest / "ordinary"
    inside.mkdir()
    baseline = dest / "base.pdf"
    if n == 3:
        # Resource paths resolve relative to the editable chapter renderer.
        shutil.copyfile(source / "render.cjs", work / "source" / "render.cjs")
        subprocess.run(["node", str(work / "source" / "render.cjs"), str(inside)], env=env, check=True)
        subprocess.run([sys.executable, str(source / "finish.py"), str(inside), str(baseline)], check=True)
        trial = work / "chapter.pdf"
    else:
        spec = json.loads((BUILD / "legacy-capsules.json").read_bytes())[f"ch{n:02}"]
        stem = spec["passName"]
        root = work / "virtual-root"
        data, = [f.parent for f in (root / "runs").glob(f"*/ch{n:02}/input.json")]
        for f in data.iterdir():
            if f.suffix.lower() in [".html", ".json"] and not f.name.startswith("pass"):
                shutil.copyfile(f, inside / f.name)
        env.update(COA_LEGACY_ROOT=str(root), COA_LEGACY_OUTPUT=str(inside), COA_SOURCE_VECTOR_BUILD=str(root), COA_PROOF_RUN=data.parent.name)
        if n in [7,9]:
            # The approved raw checkpoint renderer predates the volume's caption adjustment.
            renderer = source / "render-original.cjs"
        else:
            renderer = source / "render-legacy.cjs"
        subprocess.run(["node", str(renderer), str(n), stem], env=env, check=True)
        finish = [str(inside)] if n == 9 else [str(n), stem, str(inside)]
        subprocess.run([sys.executable, str(P / f"finish{n}.py"), *finish], check=True)
        approved, = inside.glob("Chapter-*.pdf")
        shutil.copyfile(approved, baseline)
        trial = proof / (stem + ".pdf")
    subprocess.run([sys.executable, str(P / ("swap3.py" if n == 3 else "swap.py")), str(n),
                    str(baseline), str(trial), str(proof / "outside.json"), str(dest / "chapter.pdf")], check=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("chapter", type=int, choices=[3,6,7,8,9])
    p.add_argument("rendered", type=Path)
    p.add_argument("output", type=Path)
    a = p.parse_args()
    prepare(a.chapter, a.rendered.resolve(), a.output.resolve())
