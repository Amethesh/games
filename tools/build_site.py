"""Copies the website into dist/: only what visitors may see.

    python3 tools/build_site.py            for the real site (Vercel runs this, see vercel.json)
    python3 tools/build_site.py --local    for trying it here: uses the local Supabase ("npx supabase start")

Always publish dist/, never the whole folder: data/ and supabase/ hold the exam questions with their answers.
"""
import base64
import json
import pathlib
import re
import shutil
import subprocess
import sys

from stamp_version import stamp

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
FOLDERS = ["games", "css", "js", "assets"]   # plus the pages (*.html) of the main folder


def local_config():
    """js/config.js with the address and the public key of the Supabase running on this computer."""
    out = subprocess.run(["npx", "supabase", "status", "-o", "json"], cwd=ROOT, capture_output=True, text=True,
                         shell=sys.platform == "win32")
    try:
        s = json.loads(out.stdout[out.stdout.index("{"):])
    except ValueError:
        sys.exit('Supabase is not running here. Start it first: "npx supabase start"\n' + out.stderr)
    return s["API_URL"], s.get("PUBLISHABLE_KEY") or s["ANON_KEY"]


def legacy_role(key):
    """The older keys are tokens that say what they are for: "anon" (public) or "service_role" (secret)."""
    try:
        part = key.split(".")[1]
        return json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))).get("role")
    except (IndexError, ValueError):
        return None


def main():
    local = "--local" in sys.argv
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    for page in sorted(ROOT.glob("*.html")):
        shutil.copy2(page, DIST)
    for d in FOLDERS:
        shutil.copytree(ROOT / d, DIST / d)
    config = DIST / "js/config.js"
    text = config.read_text(encoding="utf-8")
    if local:
        url, key = local_config()
        text = re.sub(r'\burl: "[^"]*"', f'url: "{url}"', text)
        text = re.sub(r'\bkey: "[^"]*"', f'key: "{key}"', text)
        config.write_text(text, encoding="utf-8")
    key = re.search(r'\bkey: "([^"]*)"', text).group(1)
    if not key or not re.search(r'\burl: "https?://[^"]+"', text):
        print('NOTE: "url" or "key" in js/config.js is empty, so nobody can log in yet (see "Setting up" in README.md).')
    if key.startswith("sb_secret_") or legacy_role(key) == "service_role":
        shutil.rmtree(DIST)
        sys.exit("STOP: js/config.js holds the SECRET key. Use the publishable key, and replace the secret one in Supabase.")
    for page in [*DIST.glob("*.html"), *(DIST / "games").glob("*.html")]:   # fresh ?v= numbers, also when nobody ran stamp_version.py
        page.write_text(stamp(page)[1], encoding="utf-8")
    print(f"dist/: {sum(1 for f in DIST.rglob('*') if f.is_file())} files")


if __name__ == "__main__":
    main()
