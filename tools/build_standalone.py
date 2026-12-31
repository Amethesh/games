"""Builds a one-file copy of a game (everything inside: scripts, question banks, styles, fonts, logo).

    python3 tools/build_standalone.py            -> standalone/fastmaths.html

It has no login and saves nothing to the database (the login scripts of the page are left out).
The file works on its own: open it in a browser, send it to students, or put it on any web host
(one file, no folders). Results stay in each student's browser; the score card has a check code.
Run again after changing the game or the question banks.
"""
import base64
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "standalone"

GAMES = {
    "fastmaths": {
        "page": "games/fast-maths.html",
        "title": "FastMaths · The 10X School",
    },
}


def data_uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


def inline_css(path):
    css = path.read_text(encoding="utf-8")

    def font(m):
        f = (path.parent / m.group(1)).resolve()
        return f'url("{data_uri(f, "font/woff2")}")'

    return re.sub(r'url\("([^"]+\.woff2)"\)', font, css)


def build(name, spec):
    page = ROOT / spec["page"]
    html = page.read_text(encoding="utf-8")
    styles = [inline_css((page.parent / h).resolve()) for h in re.findall(r'<link rel="stylesheet" href="([^"?]+)(?:\?v=[0-9a-f]*)?">', html)]
    scripts = [(page.parent / s).resolve() for s in re.findall(r'<script type="tenx/app" src="([^"?]+)(?:\?v=[0-9a-f]*)?"></script>', html)]
    scripts.insert(0, ROOT / "js/ui-icons.js")   # the page loads it before the login
    assets = {f: data_uri(ROOT / "assets" / f, "image/svg+xml") for f in [*(f"tenex/{p}.svg" for p in ["wave", "point", "cheer", "clap", "thumbs", "flex", "trophy", "sleep"])]}
    assets |= {f: data_uri(ROOT / "assets" / f, "image/png") for f in ["logo-line.png", "logo-mark.png"]}
    assets |= {f"voice/{v.name}": data_uri(v, "audio/mp4") for v in sorted((ROOT / "assets/voice").glob("*.m4a")) if not v.name.startswith(("passed", "paper"))}
    js = []
    for s in scripts:
        code = s.read_text(encoding="utf-8").replace("</script", "<\\/script")
        js.append(f"<script>/* {s.relative_to(ROOT)} */\n{code}\n</script>")
    asset_js = "window.TENX_STANDALONE = true;\nwindow.TENX_ASSETS = {" + ",".join(f'"{k}":"{v}"' for k, v in assets.items()) + "};"
    out = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{spec["title"]}</title>
<link rel="icon" href="{data_uri(ROOT / "assets/favicon.png", "image/png")}">
<!-- One-file copy built by tools/build_standalone.py from {spec["page"]}. Do not edit by hand. -->
{"".join(f"<style>{c}</style>" for c in styles)}
</head>
<body>
<main id="app"></main>
<script>{asset_js}</script>
{chr(10).join(js)}
</body>
</html>
"""
    OUT.mkdir(exist_ok=True)
    dest = OUT / f"{name}.html"
    dest.write_text(out, encoding="utf-8")
    print(f"{dest.relative_to(ROOT)}: {dest.stat().st_size // 1024} KB")


if __name__ == "__main__":
    for n, sp in GAMES.items():
        build(n, sp)
