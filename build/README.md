# Rebuilding the College of Alameda edition

The build starts with the editable, normalized sources for all 17 chapters. It also typesets the front matter, appendices, compact answer key, index and cover. No PDF from an earlier build is an input. The approved release PDF is the comparison reference.

## Windows x64

Use a licensed Windows installation, Python 3.12 x64 and Git. The build was developed with Python 3.12.14. The font inventory in `assembly-source-manifest.json` records exact file hashes for the Windows/Office fonts present during the approved build. Some are fallback faces. Use legally installed fonts on the build machine. Windows font binaries are excluded from source distribution. [Microsoft font guidance](https://learn.microsoft.com/en-us/typography/fonts/font-faq)

In PowerShell, from a fresh repository checkout, use empty sibling directories for tools and output. The first build requires network access for pinned assets. The browser renders locally.

```powershell
py -3.12 -m venv ..\coa-python
$python = (Resolve-Path ..\coa-python\Scripts\python.exe).Path
& $python -m pip install --only-binary=:all: --require-hashes -r build\requirements-win-x64.lock
& $python build\toolchain.py ..\coa-tools
$node = (Resolve-Path ..\coa-tools\node-v24.22.1-win-x64).Path
$env:PATH = "$node;$env:PATH"
$env:COA_CHROME = (Resolve-Path ..\coa-tools\chrome-win64\chrome.exe).Path
& (Join-Path $node 'npm.cmd') ci --ignore-scripts --prefix build
& $python build\assemble.py ..\coa-build
```

The toolchain helper verifies the Node and Chrome for Testing archives against the recorded hashes and compares the local font inventory. Playwright is pinned in the npm lockfile. Chapter layout and math retain the bundled MathJax 3.2.2 SVG renderer and its license. Source media are fetched by exact URL at the [pinned OpenStax revision](https://github.com/openstax/osbooks-university-physics-bundle/tree/db44eb99e9aa1d918fd8cf182f82ccdece9c7b11) and checked against SHA-256. Additional artwork and PhET captures have their own provenance in the edition credits.

## Build order

1. Render the chapter HTML, local math and layout rules, caption placements and active artwork. The pinned source-media manifest and SVG layer recipes supply referenced illustrations. Three obsolete photographs and two superseded screenshots use dimension-only placeholders in this intermediate step.
2. For Chapters 3, 6, 7, 8 and 9, render the ordinary layout as well as the outside-caption layout. Preserve the approved logical order and transfer only the approved caption placements and click areas. The four older chapters use passes 40, 4, 14 and 213 respectively. Chapter 9 uses the historical punctuation rule from its 54-page proof. Chapter 3 has a small checked table of coordinate adjustments for the approved side-caption boxes.
3. Typeset front matter, Appendix tables and the compact answer key. Merge the chapter and bookend segments, preserving table tags, MathML, recto starts, link annotations and return destinations.
4. Resolve the contents, continuous folios and index from the pinned semantic targets. Install the two historical simulation screenshots. Insert the approved vector cover and blank reverse, apply release typography and install the approved ladder, space-station and swing illustrations. Replacement code checks the expected page streams and placeholder image hashes.

The final output is `University-Physics-Volume-1-College-of-Alameda-Edition-v1.0.pdf`. Keep intermediate files in the output directory. To compare an independent build with the exact GitHub release download:

```powershell
& $python build\verify.py .\approved-v1.0.pdf ..\coa-build\University-Physics-Volume-1-College-of-Alameda-Edition-v1.0.pdf --report ..\coa-build\verification.json
```

The verifier checks the reference SHA-256, renders every page at 144 dpi and compares page labels, bookmarks, destination coordinates, annotation targets and rectangles, and the logical structure with alternative text and MathML. Generated PDFs can have different serialization or timestamps. Only the separately posted release asset has the published release checksum.

The upstream source manifest, `upstream-cnxml.json`, records the original license, collection and 124 CNXML modules. Each was checked against the fixed GitHub revision. The chapter and back-matter HTML files are the editable typesetting inputs with the edition’s accepted local changes.

[Checked full-volume comparison](reproduction-check.json). The clean GitHub checkout reproduced every page at 144 dpi and matched the navigation and structure checks. This test ran on the original Windows machine with a fresh toolchain and a separate working directory.
