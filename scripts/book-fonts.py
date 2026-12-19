# /// script
# dependencies = ["fonttools[woff]==4.69.1"]
# ///
"""Regenerate local webfonts from the Chinese journal with uv run scripts/book-fonts.py."""
from pathlib import Path
import re
from subprocess import run

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

revision = "8b0a1d0f5983c89bc2b93f1b5fb55f9e252744b5"
source = Path(".astro", f"NotoSerifSC-{revision}.ttf")
if not source.exists():
    source.parent.mkdir(exist_ok=True)
    url = f"https://raw.githubusercontent.com/google/fonts/{revision}/ofl/notoserifsc/"
    run(["curl", "-fsSL", url + "NotoSerifSC%5Bwght%5D.ttf", "-o", source], check=True)

articles = "\n".join(p.read_text() for p in sorted(Path("src/content/blog").glob("*.md")))
interface = "".join(
    p.read_text()
    for p in sorted(Path("src").rglob("*"))
    if p.suffix in {".astro", ".ts", ".css"} and "game" not in p.parts and p.name != "play.astro"
)
summaries = "".join(re.findall(r"^(?:description:|tags:|#+ )(.+)", articles, re.M))
titles = "".join(re.findall(r"^title: (.+)", articles, re.M))
emphasis = "".join(
    re.findall(r"^#+ (.+)", articles, re.M)
    + re.findall(r"\*\*(.+?)\*\*", articles)
    + re.findall(r"^(\|.+)\n(?=\| *:?-)", articles, re.M)
)
# Keep headline glyphs independent so the homepage never downloads the full reading face.
for face, text, weight in [
    ("ui", interface + summaries, 500),
    ("title", titles, 700),
    ("bold", emphasis, 700),
    ("book", articles, 475),
]:
    font = TTFont(source, recalcTimestamp=False)
    part = subset.Subsetter()
    part.populate(text="".join(c for c in text if ord(c) >= 0x2000))
    part.subset(font)
    instantiateVariableFont(font, {"wght": weight}, inplace=True)
    # The variable source otherwise keeps its default ExtraLight name on all cuts.
    family = "Noto Serif SC " + face.title()
    for name, value in [(1, family), (2, "Regular"), (4, family), (6, family.replace(" ", ""))]:
        font["name"].setName(value, name, 3, 1, 0x409)
    font.flavor = "woff2"
    font.save(f"public/fonts/noto-sc-{face}.woff2")


# The pixel controls share the same local Simplified Chinese source as the fallback.
font = TTFont("public/fonts/ark.woff2", recalcTimestamp=False)
part = subset.Subsetter()
part.populate(text=interface + summaries + titles, unicodes=range(0x20, 0x7f))
part.subset(font)
font.save("public/fonts/ark-ui.woff2")
