"""Adds a version number to every script and stylesheet link in the app's pages, so browsers fetch
the new file after an update instead of showing an old copy from their cache.

    python3 tools/stamp_version.py           (run after changing any .js or .css file, before pushing)
    python3 tools/stamp_version.py --check   (lists pages that need it; exit code 1 if any)

Each link gets ?v=<first 8 characters of the file's SHA-1>, e.g. js/core.js?v=3fa1c09e. The number only
changes when that file changes, so browsers keep using their cached copy of everything else.
Pages: index.html, dashboard.html, certificate.html, exam.html and games/*.html (not standalone/).
"""
import hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = [*ROOT.glob("*.html"), *sorted((ROOT / "games").glob("*.html"))]
LINK = re.compile(r'((?:<script[^>]*\ssrc|<link[^>]*\shref)=")([^"?#:]+\.(?:js|css))(?:\?v=[0-9a-f]*)?(")')


def version(path):
    return hashlib.sha1(path.read_bytes()).hexdigest()[:8]


def stamp(page):
    html = page.read_text(encoding="utf-8")

    def sub(m):
        f = (page.parent / m.group(2)).resolve()
        if not f.is_file():
            print(f"  {page.relative_to(ROOT)}: {m.group(2)} not found, left as it is")
            return m.group(0)
        return f"{m.group(1)}{m.group(2)}?v={version(f)}{m.group(3)}"

    new = LINK.sub(sub, html)
    return html, new


def main():
    check = "--check" in sys.argv
    stale = []
    for page in PAGES:
        old, new = stamp(page)
        if old != new:
            stale.append(page.relative_to(ROOT))
            if not check:
                page.write_text(new, encoding="utf-8")
    if check:
        print("needs stamping: " + ", ".join(map(str, stale)) if stale else "all pages up to date")
        sys.exit(1 if stale else 0)
    print(f"stamped {len(stale)} page(s)" + (": " + ", ".join(map(str, stale)) if stale else ""))


if __name__ == "__main__":
    main()
