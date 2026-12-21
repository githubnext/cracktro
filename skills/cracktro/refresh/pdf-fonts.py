"""Regenerate PDF font resources from the bundled web fonts with fontTools and Brotli."""
import base64
import io
import json
from pathlib import Path
import zlib

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


fonts = Path(__file__).resolve().parents[1] / "engine" / "fonts"


def convert(source, family, fixed):
    font = TTFont(fonts / source, recalcTimestamp=False)
    instantiateVariableFont(font, {a.axisTag: a.defaultValue for a in font["fvar"].axes}, inplace=True)
    font.flavor = None
    # Static derivatives must not use the original OFL reserved family names.
    name = family.replace(" ", "") + "-Regular"
    for record in font["name"].names:
        value = {1: family, 3: name, 4: family + " Regular", 6: name, 16: family}.get(record.nameID)
        if value:
            record.string = value.encode(record.getEncoding())
    data = io.BytesIO()
    font.save(data)
    head = font["head"]
    cmap = font.getBestCmap()

    def units(n):
        return round(n * 1000 / head.unitsPerEm)

    def width(code):
        char = bytes([code]).decode("cp1252", errors="replace")
        return units(font["hmtx"][cmap.get(ord(char), ".notdef")][0])

    resource = dict(
        name=name, flags=33 if fixed else 32,
        bbox=[units(n) for n in (head.xMin, head.yMin, head.xMax, head.yMax)],
        ascent=units(font["hhea"].ascent), descent=units(font["hhea"].descent),
        capHeight=units(font["OS/2"].sCapHeight),
        widths=[width(code) for code in range(32, 256)],
        length=data.tell(), data=base64.b64encode(zlib.compress(data.getvalue(), 9)).decode("ascii"),
    )
    (fonts / (source.split(".")[0] + ".pdf.json")).write_text(json.dumps(resource) + "\n", encoding="ascii")


convert("MonaSansVF.woff2", "Cracktro Sans", False)
convert("MonaspaceNeonVF.woff", "Cracktro Mono", True)
