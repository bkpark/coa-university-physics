"""Build the approved print edition from normalized editable sources in a fresh directory."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from chapters import BUILD


def run(script, *arguments, env=None):
    engine = "node" if script.suffix == ".cjs" else sys.executable
    subprocess.run([engine, str(script), *map(str, arguments)], env=env, check=True)


def build(output, jobs):
    output.mkdir(parents=True, exist_ok=False)
    (output / "qa").mkdir()
    env = dict(os.environ, COA_ASSEMBLY_OUTPUT=str(output))
    env["NODE_PATH"] = os.pathsep.join(filter(None, [str(BUILD / "node_modules"), env.get("NODE_PATH")]))
    modern = [n for n in range(1, 18) if n not in range(6,10)]
    run(BUILD / "chapters.py", output / "modern", *modern, "--jobs", jobs, env=env)
    run(BUILD / "legacy.py", output / "legacy", 6, 7, 8, 9, env=env)
    run(BUILD / "bookends.py", output / "bookends", env=env)
    corrected = [3, 6, 7, 8, 9]
    for n in corrected:
        ch = f"ch{n:02}"
        work = output / ("modern" if n == 3 else "legacy") / ch
        run(BUILD / "prepare_segments.py", n, work, output / "corrected" / ch, env=env)
    volume = BUILD / "volume"
    sequence = json.loads((volume / "sequence.json").read_bytes())
    for part in sequence:
        name = part["part"]
        if name.startswith("ch"):
            path = output / ("corrected" if int(name[2:]) in corrected else "modern") / name / "chapter.pdf"
        else:
            path = output / "bookends" / ("appendices" if name == "appendix" else name) / "bookends-tagged-with-locator.pdf"
        with path.open("rb") as file:
            part.update(path=str(path), sha256=hashlib.file_digest(file, "sha256").hexdigest())
    (output / "segments.json").write_text(json.dumps(sequence, indent=2), encoding="utf8")
    for stage in ["integrate.py", "compose.py", "insert_cover.py", "cover.cjs", "release_type.py", "finish_figures.py"]:
        run(volume / stage, env=env)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("output", type=Path)
    p.add_argument("--jobs", type=int, default=3, choices=range(1,9))
    a = p.parse_args()
    build(a.output.resolve(), a.jobs)
