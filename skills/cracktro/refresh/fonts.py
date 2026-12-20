"""Local FontTools backend for fonts.mjs. Treat deck sources as UTF-8 text only."""

import io
import os
from pathlib import Path
import re
import sys

try:
    from fontTools import subset
    from fontTools.ttLib import TTFont, TTLibError, woff2
except ImportError as error:
    sys.exit(f"fonts.mjs requires fontTools with Brotli (python3 -m pip install 'fonttools[woff]'): {error}")

if not woff2.haveBrotli:
    sys.exit("fonts.mjs requires fontTools with Brotli (python3 -m pip install 'fonttools[woff]')")


def text_files(path):
    if not path.is_dir():
        if not path.is_file():
            sys.exit(f"Expected a text file or deck directory: {path}")
        yield path
        return

    def fail(error):
        raise error

    for root, dirs, files in os.walk(path, onerror=fail):
        dirs[:] = [d for d in dirs if not d.startswith(".") and d not in ("node_modules", "engine")]
        for name in files:
            source = Path(root, name)
            if source.suffix.lower() not in (".js", ".mjs", ".md", ".html", ".json", ".txt"):
                continue
            if not source.is_symlink() and source.is_file():
                yield source


def check_license(font, source):
    names = font["name"]
    # Some families put the reservation in the trademark rather than the copyright.
    notices = [names.getDebugName(i) or "" for i in (0, 7)]
    license_text = "\n".join(names.getDebugName(i) or "" for i in (13, 14)).strip()
    licenses = [license_text] if license_text else []
    for path in source.parent.iterdir():
        stem = path.stem.lower()
        if path.suffix.lower() not in ("", ".txt", ".md") or path.is_symlink() or not path.is_file():
            continue
        family, _, suffix = stem.rpartition("-")
        if stem in ("ofl", "license", "licence") or (
            family and suffix in ("license", "licence", "ofl") and source.stem.lower().startswith(family)
        ):
            licenses.append(path.read_text(encoding="utf-8-sig"))

    ofl = re.compile(r"\b(?:open\s*font\s*licen[cs]e|OFL)\b", re.I)
    if not licenses or not all(ofl.search(text) for text in licenses):
        print("Warning: non-OFL or unknown licence; verify modification and redistribution rights.", file=sys.stderr)
    for notice in notices + licenses:
        # The standard OFL definitions and conditions mention RFNs even when none are reserved.
        header = re.split(r"(?im)^\s*(?:PREAMBLE|DEFINITIONS)\s*$", notice, maxsplit=1)[0]
        if re.search(r"\bReserved\s+Font\s+Names?\b", header, re.I):
            print("Warning: Reserved Font Name declared; rename the subset or obtain permission before distribution.", file=sys.stderr)
            break


def main(source, deck, output):
    chars = set()
    for path in text_files(deck):
        chars.update(path.read_text(encoding="utf-8-sig"))
    chars.difference_update("\r\n\t")
    if not chars:
        sys.exit(f"No text found in {deck}")

    with TTFont(source) as font:
        check_license(font, source)
        wanted = {ord(c) for c in chars}
        supported = wanted.intersection(font.getBestCmap() or {})
        if not supported:
            sys.exit("Font covers none of the requested characters")
        missing = sorted(wanted - supported)
        if missing:
            codes = ", ".join(f"U+{code:04X}" for code in missing[:12])
            print(f"Warning: {len(missing)} characters missing from source font: {codes}", file=sys.stderr)

        options = subset.Options()
        options.name_IDs = ["*"]
        options.name_languages = ["*"]
        subsetter = subset.Subsetter(options=options)
        subsetter.populate(unicodes=supported)
        subsetter.subset(font)
        font.flavor = "woff2"
        data = io.BytesIO()
        font.save(data)

    with output.open("xb") as out:
        out.write(data.getbuffer())
    print(output)


if __name__ == "__main__":
    try:
        main(*(Path(arg) for arg in sys.argv[1:]))
    except (OSError, ValueError, TTLibError) as error:
        sys.exit(f"fonts.mjs: {error}")
