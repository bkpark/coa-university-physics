# Edition figure overrides

These three files are the exact artwork embedded in v1.0. The manifest records each caption, accessible description, image hash, source identity, and the change to its page drawing instructions.

| Figure | Printed page | Physical PDF page | Artwork |
|---|---:|---:|---|
| 12.1 | 465 | 479 | Original carpenter and ladder image created with ChatGPT for this edition. Replaces the stilt-walker photograph. |
| 13.33 | 541 | 555 | NASA photograph S134-E-010592, taken May 29, 2011 by an STS-134 crew member aboard Endeavour. Replaces the ESA/David Ducros illustration. [Photograph and credit](https://www.nasa.gov/image-article/international-space-station-29/) · [Original JPEG](https://www.nasa.gov/wp-content/uploads/2023/03/s134e010592.jpg) · [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) |
| 15.24 | 612 | 626 | Original swing and rider image created with ChatGPT for this edition. Replaces the Bob Mical photograph. |

All three images retain their full frame and original proportions. The exact generation model for the two ChatGPT images was unspecified.

## Applying the changes

The [pinned OpenStax source](https://github.com/openstax/osbooks-university-physics-bundle/tree/db44eb99e9aa1d918fd8cf182f82ccdece9c7b11) supplies the underlying textbook. These overrides require the previously typeset, normalized 823-page College of Alameda Edition PDF with SHA-256 `6b24f49abe4e231330d14eae0c61a7dea1d19d05b79293be8cd2123f1a266122`. The [full source build](../../build/README.md) creates its own intermediate pages using blank, dimension-matched placeholders. It does not need the earlier PDF or the superseded photographs. The command below supports comparisons with an existing historical input.

Use Python with `pypdf==6.21.4` and `Pillow==13.0.0`. From this directory, run `python apply_overrides.py path/to/normalized-edition.pdf` to check all three changes in memory. Add `--output checked-copy.pdf` to write a new file. The script verifies input and asset digests and the resulting page drawing instructions, replaces the image objects, and updates tagged figure descriptions. PDF object serialization may differ from the reviewed binary. Use the release asset and its published SHA-256 for a byte-exact copy.
