# -*- coding: utf-8 -*-
"""Build the public site folder from the saved log."""

import json
import shutil

import server

ROOT = server.ROOT
SITE = ROOT / "site"
STATIC_FILES = ("index.html", "app.css", "app.js", "read.js", "community.json", "choose.jpg", "addhunt.jpg")


def relativize(value):
    if isinstance(value, str) and value.startswith("/media/"):
        return "media/" + value[len("/media/") :]
    if isinstance(value, list):
        return [relativize(item) for item in value]
    if isinstance(value, dict):
        return {key: relativize(item) for key, item in value.items()}
    return value


def main():
    if SITE.exists():
        shutil.rmtree(SITE)
    SITE.mkdir()
    for name in STATIC_FILES:
        shutil.copy(server.STATIC / name, SITE / name)
    media_out = SITE / "media"
    media_out.mkdir()
    for image in sorted(server.MEDIA.glob("*.jpg")):
        shutil.copy(image, media_out / image.name)
    conn = server.connect()
    try:
        payload = {"creatures": relativize(server.creature_payload(conn))}
    finally:
        conn.close()
    (SITE / "creatures.json").write_text(json.dumps(payload), encoding="utf-8")
    print("Wrote %s" % SITE)


if __name__ == "__main__":
    main()
