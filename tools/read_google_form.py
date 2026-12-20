"""Lists the questions of a Google Form with the ids the website needs to send answers to it.

    python3 tools/read_google_form.py <form link>
    python3 tools/read_google_form.py saved-form-page.html     (a page saved from the browser)

Used for register.html: if the school changes the Student Application Form in Google Forms, run this and
copy the entry ids and option texts into FORM at the top of js/register.js.
The form must be open to anyone with the link (no Google sign-in).
"""
import json, re, sys, urllib.request

TYPES = {0: "short answer", 1: "paragraph", 2: "multiple choice", 3: "dropdown", 4: "checkboxes",
         5: "linear scale", 7: "grid", 9: "date", 10: "time", 13: "file upload"}


def load(src):
    if src.startswith("http"):
        src = re.sub(r"/(viewform|formResponse)(\?.*)?$", "/viewform", src)
        with urllib.request.urlopen(src) as r:
            return r.read().decode("utf-8")
    return open(src, encoding="utf-8").read()


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    html = load(sys.argv[1])
    m = re.search(r"FB_PUBLIC_LOAD_DATA_ = (.*?);</script>", html, re.S)
    if not m:
        sys.exit("No form data found (the form may need a Google sign-in).")
    d = json.loads(m.group(1))
    f = d[1]
    print("Form:", f[8] or d[3])
    print("Send to:", "https://docs.google.com/forms/d/" + d[14] + "/formResponse")
    if "emailAddress" in html or '"Email"' in html or ">Email<" in html:
        print("Collects email: yes (send it as emailAddress)")
    for q in f[1] or []:
        title, kind = q[1], q[3]
        if len(q) <= 4 or not q[4]:
            print(f"\n[{TYPES.get(kind, 'section/text')}] {title}")
            continue
        for a in q[4]:
            req = "required" if len(a) > 2 and a[2] else "optional"
            print(f"\n{title}\n  entry.{a[0]}  ({TYPES.get(kind, kind)}, {req})")
            if kind == 9:
                print(f"  send as entry.{a[0]}_year, entry.{a[0]}_month, entry.{a[0]}_day")
            for o in a[1] or []:
                print("   -", o[0])
    if f[2] and f[2][0]:
        print("\nThank-you message:", f[2][0])


if __name__ == "__main__":
    main()
