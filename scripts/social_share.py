#!/usr/bin/env python3
"""Generate/check original social cards for the site and every published exam hub.

Hugo owns front matter and publication decisions. This script consumes its CSV
listing rather than introducing a second YAML parser. Rendering requires the
existing local rsvg-convert; checks need only Python's standard library + Hugo.
"""
import argparse
import csv
from datetime import datetime, timezone
import hashlib
import html
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import re
import struct
import subprocess
import sys
import textwrap
import urllib.request
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "data/social_share.json"
ASSET_DIR = ROOT / "static/images/social"
WIDTH, HEIGHT = 1200, 630
ORIGIN = "https://pathtoscrubs.com"
ILLUSTRATION = ROOT / "static/images/next-chapter.svg"
SITE_COPY = ("Prepare for your", "next step in care.")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def published_rows():
    result = subprocess.run(["hugo", "list", "published"], cwd=ROOT,
                            capture_output=True, text=True, check=True)
    return list(csv.DictReader(io.StringIO(result.stdout)))


def direct_exam_id(source):
    match = re.search(r"^exam_id:\s*[\"']?([a-z0-9][a-z0-9-]*)[\"']?\s*$",
                      (ROOT / source).read_text(), re.M)
    return match[1] if match else None


def published_hubs():
    hubs = []
    for row in published_rows():
        source = row["path"]
        if not re.fullmatch(r"content/exams/(?:[^/]+/)+_index\.md", source):
            continue
        raw = (ROOT / source).read_text()
        exam_id = direct_exam_id(source)
        if not exam_id:
            if re.search(r"^layout:\s*[\"']?exam[\"']?\s*$", raw, re.M):
                raise ValueError(f"Published exam hub requires a plain canonical exam_id: {source}")
            continue  # Provider/family branches are not separate exam banks.
        short = re.search(r"^linkTitle:\s*(.+?)\s*$", raw, re.M)
        label = short[1].strip("\"'") if short and short[1] not in ("|", ">", "|-", ">-") else row["title"]
        if not short and len(label) > 22:
            acronym = re.search(r"\(([A-Z][A-Z0-9/-]{1,20})\)", label)
            if acronym:
                prefix = re.match(r"^((?:[A-Z]{2,8} ){1,3})", label)
                brand = prefix[1].strip() if prefix else ""
                label = " ".join(x for x in [brand, acronym[1]] if x)
        hub = {"examId": exam_id, "title": row["title"], "label": label,
               "route": urlparse(row["permalink"]).path, "source": source}
        subtitle = re.search(r"^social_subtitle:\s*(.+?)\s*$", raw, re.M)
        if subtitle:
            hub["subtitle"] = subtitle[1].strip("\"'")
        hubs.append(hub)
    if len({x["examId"] for x in hubs}) != len(hubs):
        raise ValueError("Published exam hubs have duplicate exam_id values")
    return sorted(hubs, key=lambda x: x["examId"])


def text_node(text, x, y, size, fill="#172f3b", family="sans-serif", weight=400):
    return f'<text x="{x}" y="{y}" fill="{fill}" font-family="{family}" font-size="{size}" font-weight="{weight}">{html.escape(text)}</text>'


def svg_card(card):
    art = ILLUSTRATION.read_text()
    art = art[art.index(">") + 1:art.rindex("</svg>")]
    is_site = card["examId"] is None
    lines = SITE_COPY if is_site else textwrap.wrap(card["label"], width=22, break_long_words=False)
    if len(lines) > 4:
        raise ValueError(f"Review a shorter social title for {card['examId']}: {card['title']}")
    size, start, step = {1: (68, 270, 78), 2: (68, 255, 78),
                         3: (56, 236, 68), 4: (48, 228, 60)}[len(lines)]
    title = "\n".join(text_node(line, 70, start + i * step, size, family="Georgia, serif") for i, line in enumerate(lines))
    subtitle_y = start + (len(lines) - 1) * step + 86
    return (f'''<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" viewBox="0 0 {WIDTH} {HEIGHT}">
<title>{html.escape(card['alt'])}</title>
<desc>Original Path to Scrubs artwork with a scrub top, notebook and study path.</desc>
<rect width="1200" height="630" fill="#eef5f6"/>
<path d="M886 0H1200V630H754Z" fill="#0a4b47"/>
<path d="M926 0H947L815 630H794Z" fill="#b7d2cb"/>
<rect x="70" y="60" width="58" height="58" rx="15" fill="#12645e"/>
<path d="m90 72-11 7 4 11 6-3v21h21V87l6 3 4-11-11-7-10 10z" fill="#fffdf7"/>
<path d="m90 72 9 10 10-10" fill="none" stroke="#b7d2cb" stroke-width="2"/>
{text_node('Path to Scrubs', 145, 100, 33, weight=700)}
{text_node('NURSING & HEALTHCARE EXAM PREP', 72, 165, 15, fill='#12645e', weight=700)}
{title}
{text_node(card.get('subtitle', 'Original practice. Clear explanations.'), 73, subtitle_y, 25, fill='#50636c')}
<path d="M74 518H613" stroke="#cadbdc" stroke-width="2"/>
{text_node('pathtoscrubs.com', 74, 565, 24, fill='#0a4b47', weight=700)}
<g fill="none" transform="translate(713 121) scale(.72)">{art}</g>
</svg>\n''').encode()


def desired_cards():
    cards = [{"examId": None, "title": "Path to Scrubs", "label": "Path to Scrubs", "route": "/", "source": "site",
              "alt": "Path to Scrubs — original nursing and healthcare exam practice"}]
    for hub in published_hubs():
        cards.append({**hub, "alt": f"{hub['title']} preparation with Path to Scrubs"})
    for card in cards:
        svg = svg_card(card)
        stem = "site" if card["examId"] is None else card["examId"]
        base = f"/images/social/{stem}-{digest(svg)[:16]}"
        card.update({"image": base + ".png", "svg": base + ".svg",
                     "width": WIDTH, "height": HEIGHT, "type": "image/png",
                     "svgSha256": digest(svg)})
        yield card, svg


def png_size(path):
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise ValueError(f"Not a PNG: {path}")
    return struct.unpack(">II", data[16:24])


def generate():
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    cards = []
    for card, svg in desired_cards():
        source = ROOT / "static" / card["svg"].lstrip("/")
        raster = ROOT / "static" / card["image"].lstrip("/")
        source.write_bytes(svg)
        subprocess.run(["rsvg-convert", "--width", str(WIDTH), "--height", str(HEIGHT),
                        "--output", str(raster), str(source)], check=True)
        if png_size(raster) != (WIDTH, HEIGHT):
            raise ValueError(f"Incorrect image size: {raster}")
        cards.append({**card, "pngSha256": digest(raster.read_bytes())})
    manifest = {"version": 1, "site": cards[0],
                "exams": {x["examId"]: x for x in cards[1:]}}
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(f"Generated site card and {len(cards) - 1} exam cards (1200×630).")


def check():
    manifest = json.loads(MANIFEST.read_text())
    expected = list(desired_cards())
    actual = [manifest["site"], *manifest["exams"].values()]
    if len(actual) != len(expected):
        raise ValueError("Social card set differs from public hubs; run npm run social:generate")
    for card, svg in expected:
        saved = manifest["site"] if card["examId"] is None else manifest["exams"].get(card["examId"])
        if not saved or {k: v for k, v in saved.items() if k != "pngSha256"} != card:
            raise ValueError(f"Social metadata changed for {card['title']}; regenerate cards")
        source = ROOT / "static" / card["svg"].lstrip("/")
        raster = ROOT / "static" / card["image"].lstrip("/")
        if source.read_bytes() != svg or digest(raster.read_bytes()) != saved["pngSha256"]:
            raise ValueError(f"Social image bytes differ from the reviewed manifest: {card['title']}")
        if png_size(raster) != (WIDTH, HEIGHT):
            raise ValueError(f"Social image dimensions differ: {card['title']}")
    print(f"Verified {len(expected)} social cards, source hashes, PNG hashes and dimensions.")
    return manifest


class MetaParser(HTMLParser):
    def __init__(self):
        super().__init__(); self.meta = {}; self.canonical = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta":
            key = attrs.get("property", attrs.get("name"))
            if key:
                self.meta.setdefault(key, []).append(attrs.get("content"))
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical.append(attrs.get("href"))


def fetch(url):
    request = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "PathToScrubs-release-QA/1.0"})
    with urllib.request.urlopen(request, timeout=25) as response:
        return response.status, response.headers.get_content_type(), response.read()


def check_build(build, base=None):
    manifest = check()
    # Direct bindings also cover release/update pages outside their hub subtree.
    page_bindings = {urlparse(row["permalink"]).path: exam_id
                     for row in published_rows()
                     if (exam_id := direct_exam_id(row["path"]))}
    exam_cards = sorted(manifest["exams"].values(), key=lambda card: len(card["route"]), reverse=True)
    pages = []
    live_images = {}
    for page in sorted(build.rglob("index.html")):
        route = "/" + page.parent.relative_to(build).as_posix().strip(".")
        route = route.rstrip("/") + "/" if route != "/" else "/"
        if route.startswith("/app/"):
            continue
        if route in page_bindings:
            card = manifest["exams"][page_bindings[route]]
        else:
            card = next((c for c in exam_cards if route.startswith(c["route"])), manifest["site"])
        expected = {"og:image": ORIGIN + card["image"],
                           "og:image:secure_url": ORIGIN + card["image"],
                           "og:image:type": "image/png", "og:image:width": str(WIDTH),
                           "og:image:height": str(HEIGHT), "og:image:alt": card["alt"],
                           "og:url": ORIGIN + route, "twitter:card": "summary_large_image",
                           "twitter:image": ORIGIN + card["image"],
                           "twitter:image:alt": card["alt"]}
        def inspect(raw, label):
            parser = MetaParser(); parser.feed(raw)
            for key, value in expected.items():
                if parser.meta.get(key) != [value]:
                    raise ValueError(f"{label}: {key} expected exactly {value!r}, found {parser.meta.get(key)!r}")
            if parser.canonical != [ORIGIN + route]:
                raise ValueError(f"{label}: canonical URL does not match {ORIGIN + route}")
        inspect(page.read_text(), str(page))
        built = build / card["image"].lstrip("/")
        if digest(built.read_bytes()) != card["pngSha256"]:
            raise ValueError(f"Built social image bytes differ: {built}")
        result = {"route": route, "examId": card["examId"], "canonicalURL": ORIGIN + route,
                  "imageURL": ORIGIN + card["image"], "pngSha256": card["pngSha256"],
                  "width": WIDTH, "height": HEIGHT, "builtMetadata": "PASS"}
        if base:
            status, mime, raw = fetch(base.rstrip("/") + route)
            if status != 200 or mime != "text/html":
                raise ValueError(f"Live page is not HTML/200: {route} ({status}, {mime})")
            inspect(raw.decode(), base.rstrip("/") + route)
            if card["image"] not in live_images:
                image_status, image_mime, data = fetch(base.rstrip("/") + card["image"])
                if image_status != 200 or image_mime != "image/png" or digest(data) != card["pngSha256"]:
                    raise ValueError(f"Live social image differs: {card['image']}")
                live_images[card["image"]] = {"status": image_status, "mime": image_mime,
                                             "sha256": digest(data), "bytes": len(data)}
            result["liveMetadata"] = "PASS"
        pages.append(result)
    if not pages:
        raise ValueError(f"No website HTML found in {build}")
    missing_hubs = {card["route"] for card in exam_cards} - {page["route"] for page in pages}
    if missing_hubs:
        raise ValueError(f"Published exam hubs missing from build: {sorted(missing_hubs)}")
    print(f"Verified unique Open Graph/Twitter image metadata and image bytes on {len(pages)} built pages" + (" and live routes." if base else "."))
    return {"status": "PASS", "checkedAtUtc": datetime.now(timezone.utc).isoformat(),
            "verificationKind": "source_build_live" if base else "source_build",
            "build": str(build), "liveBase": base,
            "manifestSha256": digest(MANIFEST.read_bytes()), "site": manifest["site"],
            "sourceHashes": {str(p.relative_to(ROOT)): digest(p.read_bytes()) for p in
                             [Path(__file__), ILLUSTRATION,
                              ROOT / "layouts/partials/hugopress/modules/scrubs/hooks/head-end.html"]},
            "exams": manifest["exams"], "pages": pages, "liveImages": live_images,
            "runningFlutterAppVerified": False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--check-build", action="store_true")
    parser.add_argument("--build", type=Path, default=ROOT / "public")
    parser.add_argument("--base", help="Optional live origin; verifies live metadata and exact PNG bytes too")
    parser.add_argument("--output", type=Path, help="JSON receipt file for source/build/live card evidence")
    args = parser.parse_args()
    if args.check_build:
        try:
            report = check_build(args.build.resolve(), args.base)
        except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
            if args.output:
                args.output.parent.mkdir(parents=True, exist_ok=True)
                args.output.write_text(json.dumps({"status": "FAIL",
                    "checkedAtUtc": datetime.now(timezone.utc).isoformat(),
                    "build": str(args.build.resolve()), "liveBase": args.base,
                    "error": str(error)}, indent=2) + "\n")
            raise
        if args.output:
            args.output.parent.mkdir(parents=True, exist_ok=True)
            args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    elif args.check:
        check()
    else:
        generate()


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        print(f"Social card check failed: {error}", file=sys.stderr)
        sys.exit(1)
