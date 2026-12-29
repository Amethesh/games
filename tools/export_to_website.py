#!/usr/bin/env python3
"""Copy the students' games into the website (Amethesh/10xSchool) under public/games/.

    python3 tools/export_to_website.py /path/to/10xschool

Only the games, the hub and the progress dashboard go across. Exams, answer keys,
certificates, workbooks, tools and the lesson videos stay here. The website's login
check (src/lib/supabase/middleware.ts) keeps /games for logged-in students.
Run it again after changing the games; it replaces public/games/ each time.
"""
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PAGES = ["index.html", "dashboard.html"]
DIRS = ["games", "css", "js", "assets"]
SKIP = {
    "js/exam.js", "js/certificate.js",                  # exam and certificate pages
    "js/data/exams-m3.js", "js/data/practice-m3.js",    # exam questions with answers
    "assets/certificate", "assets/exams",
}
# Hub buttons for pages that stay off the website.
HUB_CUT = re.compile(r'\s*<a class="btn[^"]*" href="(?:exam|certificate)\.html[^"]*">[^<]*</a>')


def main(site):
    if not os.path.isfile(os.path.join(site, "next.config.ts")):
        sys.exit("not the website folder: %s" % site)
    out = os.path.join(site, "public", "games")
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)
    for p in PAGES:
        shutil.copy2(os.path.join(ROOT, p), os.path.join(out, p))
    for d in DIRS:
        for top, dirs, files in os.walk(os.path.join(ROOT, d)):
            rel = os.path.relpath(top, ROOT)
            dirs[:] = [x for x in dirs if os.path.join(rel, x) not in SKIP]
            for f in files:
                r = os.path.join(rel, f)
                if r in SKIP or f.startswith("."):
                    continue
                os.makedirs(os.path.join(out, rel), exist_ok=True)
                shutil.copy2(os.path.join(ROOT, r), os.path.join(out, r))
    hub = os.path.join(out, "index.html")
    s = open(hub, encoding="utf-8").read()
    s, n = HUB_CUT.subn("", s)
    open(hub, "w", encoding="utf-8").write(s)
    left = [r for r in ("exam.html", "certificate.html", "register.html") if r in s]
    if left:
        sys.exit("hub still links to %s" % ", ".join(left))
    count = sum(len(f) for _, _, f in os.walk(out))
    print("copied %d files to %s (removed %d exam/certificate buttons)" % (count, out, n))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
