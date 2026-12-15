"""Submit changed canonical pages to IndexNow after verified publication."""
import argparse
import json
import re
import subprocess
import time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
HOST = "axoryn.es"
BASE = "https://" + HOST
KEY = "a89cf57d9c6e4b7f8e164ab3d05c2f71"
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"

def sitemap(data):
    urls = {e.findtext(NS + "loc") for e in ET.fromstring(data).findall(NS + "url")}
    if not all(u and re.fullmatch(r"https://axoryn\.es/(?:[A-Za-z0-9_/-]+\.html)?", u) for u in urls):
        raise ValueError("Unexpected sitemap URL")
    return urls

def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)

def path_for(url):
    return url[len(BASE)+1:] or "index.html"

def select(current, previous, changed, all_pages=False):
    if all_pages:
        return sorted(current | previous)
    shared = any(p.startswith(("css/", "js/", "img/")) for p in changed)
    return sorted((current ^ previous) | {u for u in current & previous
                   if shared or path_for(u) in changed})

def fetch(url):
    with urlopen(Request(url, headers={"User-Agent": "Axoryn-IndexNow/1.0", "Cache-Control": "no-cache"}), timeout=15) as response:
        if response.geturl() != url:
            raise ValueError("Unexpected redirect: " + url)
        return response.read()

def verify(current, urls):
    if fetch(BASE + "/" + KEY + ".txt").decode().strip() != KEY:
        raise ValueError("Public verification key mismatch")
    if sitemap(fetch(BASE + "/sitemap.xml")) != current:
        raise ValueError("Public sitemap does not match the deployed revision")
    for url in urls:
        if url in current:
            if fetch(url) != (ROOT / path_for(url)).read_bytes():
                raise ValueError("Public page is not the expected revision: " + url)
        else:
            try:
                fetch(url)
            except HTTPError as exc:
                if exc.code in (404, 410):
                    continue
                raise
            raise ValueError("Removed page is still accessible: " + url)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--before")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    current = sitemap((ROOT / "sitemap.xml").read_bytes())
    previous = current
    changed = set()
    if args.before:
        previous = sitemap(git("show", args.before + ":sitemap.xml"))
        changed = set(git("diff", "--name-only", "--no-renames", args.before, "HEAD").decode().splitlines())
        # First deployment of this integration sends an initial snapshot.
        args.all = args.all or KEY + ".txt" in changed
    elif not args.all:
        parser.error("--before or --all is required")
    urls = select(current, previous, changed, args.all)
    print("Selected:", json.dumps(urls))
    if args.dry_run or not urls:
        return
    for attempt in range(12):
        try:
            verify(current, urls)
            break
        except (URLError, ValueError) as exc:
            if attempt == 11:
                raise
            print("Waiting for matching public deployment:", exc, flush=True)
            time.sleep(20)
    payload = {"host": HOST, "key": KEY, "keyLocation": BASE + "/" + KEY + ".txt", "urlList": urls}
    request = Request("https://api.indexnow.org/indexnow", data=json.dumps(payload).encode(),
                      headers={"Content-Type": "application/json; charset=utf-8"}, method="POST")
    with urlopen(request, timeout=30) as response:
        if response.status not in (200, 202):
            raise RuntimeError("Unexpected IndexNow response: " + str(response.status))
        print("IndexNow accepted notification:", response.status, "(not an indexing guarantee)")

if __name__ == "__main__":
    main()
