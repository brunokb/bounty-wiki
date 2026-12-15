# -*- coding: utf-8 -*-
"""Local Bounty Wiki server. Run: python3 app/server.py --open"""

from __future__ import print_function

import hashlib
import json
import mimetypes
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from parser import close_enough, combine, levenshtein, normalize_name, parse_tokens

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
STATIC = APP / "static"
DATA = ROOT / "data"
MEDIA = DATA / "media"
DB_PATH = DATA / "bounty.sqlite"
BOUNTY = ROOT / "bounty"
OCR_BIN = APP / "bin" / "ocr"
MAX_BODY = 80 * 1024 * 1024

SEED = [
    {
        "creature": "Bluebeak",
        "difficulty": "Master",
        "kills": 385,
        "kills_required": 455,
        "kills_done": 256,
        "minutes": 25,
        "reward_xp": 27300000,
        "xp_per_hour": 9018794,
        "completed": 0,
        "monsters": [
            {"name": "Lion Hydra", "kills": 390},
            {"name": "Bluebeak", "kills": 385},
        ],
        "files": ["IMG_7522.PNG", "IMG_7523.PNG"],
        "created_at": "2026-12-13T20:32:00",
    },
    {
        "creature": "Fury",
        "difficulty": "Master",
        "kills": 333,
        "kills_required": 585,
        "kills_done": 585,
        "minutes": 19,
        "reward_xp": 35100000,
        "xp_per_hour": 11612386,
        "completed": 1,
        "monsters": [
            {"name": "Fury", "kills": 333},
            {"name": "Spectre", "kills": 170},
            {"name": "Nightmare", "kills": 140},
        ],
        "files": ["IMG_7525.PNG", "IMG_7524.PNG"],
        "created_at": "2026-12-13T21:10:00",
    },
    {
        "creature": "Crypt Warrior",
        "difficulty": "Master",
        "kills": 553,
        "kills_required": 579,
        "kills_done": 579,
        "minutes": 28,
        "reward_xp": 17370000,
        "xp_per_hour": 14076000,
        "completed": 1,
        "monsters": [
            {"name": "Crypt Warrior", "kills": 553},
            {"name": "Bat", "kills": 7},
        ],
        "files": ["IMG_7530.PNG", "IMG_7529.PNG"],
        "created_at": "2026-12-14T18:00:00",
    },
    {
        "creature": "Headwalker",
        "difficulty": "Master",
        "kills": 357,
        "kills_required": 395,
        "kills_done": 395,
        "minutes": 19,
        "reward_xp": 5925000,
        "xp_per_hour": 11927000,
        "completed": 1,
        "monsters": [
            {"name": "Headwalker", "kills": 357},
            {"name": "Crusader", "kills": 339},
        ],
        "files": ["IMG_7532.PNG", "IMG_7531.PNG"],
        "created_at": "2026-12-14T19:00:00",
    },
    {
        "creature": "Mitmah Seer",
        "difficulty": "Master",
        "kills": 253,
        "kills_required": 334,
        "kills_done": 334,
        "minutes": 13,
        "reward_xp": 10020000,
        "xp_per_hour": 13849000,
        "completed": 1,
        "monsters": [
            {"name": "Mitmah Seer", "kills": 253},
            {"name": "Mitmah Scout", "kills": 61},
            {"name": "Iks Yapunac", "kills": 41},
        ],
        "files": ["IMG_7534.PNG", "IMG_7533.PNG"],
        "created_at": "2026-12-14T20:00:00",
    },
]


def connect():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def rate_note(monsters, minutes):
    if not monsters or not minutes:
        return ""
    parts = []
    for monster in monsters:
        kills = monster.get("kills") or 0
        if kills <= 0:
            continue
        per_hour = int(round(float(kills) / float(minutes) * 60.0))
        parts.append("%s %s/h" % (monster.get("name"), "{:,}".format(per_hour)))
    return ", ".join(parts)


def side_note(creature, monsters, minutes=None):
    noted = rate_note(monsters, minutes)
    if noted:
        return noted
    others = [
        monster
        for monster in monsters or []
        if monster.get("name", "").casefold() != (creature or "").casefold()
    ]
    if not others:
        return ""
    parts = ["%d %s" % (monster["kills"], monster["name"]) for monster in others]
    return ", ".join(parts)


def apply_creature_kills(creature, monsters, kills):
    if not creature or not kills:
        return
    key = creature.casefold()
    for monster in monsters or []:
        if (monster.get("name") or "").casefold() == key:
            monster["kills"] = kills
            return


def auto_note_values(creature, monsters, minutes):
    values = set()
    for note in (
        rate_note(monsters, minutes),
        side_note(creature, monsters, minutes),
        side_note(creature, monsters),
    ):
        if note:
            values.add(note)
    return values


def shown_note(creature, monsters, minutes, stored, kills):
    stored = (stored or "").strip()
    if stored and stored not in auto_note_values(creature, monsters, minutes):
        return stored
    synced = [dict(monster) for monster in monsters or []]
    apply_creature_kills(creature, synced, kills)
    return rate_note(synced, minutes) or side_note(creature, synced)


def prepare_jpeg(src, dest):
    result = subprocess.run(
        [
            "sips",
            "-s",
            "format",
            "jpeg",
            "-s",
            "formatOptions",
            "72",
            "-Z",
            "1800",
            str(src),
            "--out",
            str(dest),
        ],
        capture_output=True,
    )
    return result.returncode == 0 and Path(dest).exists() and Path(dest).stat().st_size > 0


def store_jpeg_file(src_path):
    MEDIA.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(suffix=".jpg", dir=str(MEDIA))
    os.close(fd)
    temp_path = Path(temp_name)
    try:
        if not prepare_jpeg(src_path, temp_path):
            return None
        blob = temp_path.read_bytes()
        digest = hashlib.sha1(blob).hexdigest()
        dest = MEDIA / (digest + ".jpg")
        if not dest.exists():
            os.replace(str(temp_path), str(dest))
        return "/media/" + digest + ".jpg", dest
    finally:
        if temp_path.exists():
            temp_path.unlink()


def init_db():
    DATA.mkdir(parents=True, exist_ok=True)
    MEDIA.mkdir(parents=True, exist_ok=True)
    fresh = not DB_PATH.exists()
    conn = connect()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS runs (
            id INTEGER PRIMARY KEY,
            creature TEXT NOT NULL,
            difficulty TEXT,
            kills INTEGER,
            kills_required INTEGER,
            kills_done INTEGER,
            minutes REAL,
            reward_xp INTEGER,
            xp_per_hour INTEGER,
            completed INTEGER DEFAULT 0,
            monsters TEXT,
            note TEXT,
            images TEXT,
            created_at TEXT DEFAULT (datetime('now'))
        )
        """
    )
    if fresh:
        print("Saving your existing bounty photos into the log…")
        for item in SEED:
            images = []
            for name in item["files"]:
                source = BOUNTY / name
                if not source.exists():
                    continue
                stored = store_jpeg_file(source)
                if stored:
                    images.append(stored[0])
            conn.execute(
                """
                INSERT INTO runs (
                    creature, difficulty, kills, kills_required, kills_done,
                    minutes, reward_xp, xp_per_hour, completed, monsters,
                    note, images, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    item["creature"],
                    item["difficulty"],
                    item["kills"],
                    item["kills_required"],
                    item["kills_done"],
                    item["minutes"],
                    item["reward_xp"],
                    item["xp_per_hour"],
                    item["completed"],
                    json.dumps(item["monsters"]),
                    side_note(item["creature"], item["monsters"], item["minutes"]),
                    json.dumps(images),
                    item["created_at"].replace("T", " "),
                ),
            )
    conn.execute(
        "UPDATE runs SET created_at = REPLACE(created_at, 'T', ' ') WHERE created_at LIKE '%T%'"
    )
    conn.commit()
    conn.close()


def run_from_row(row):
    monsters = json.loads(row["monsters"] or "[]")
    minutes = row["minutes"]
    return {
        "id": row["id"],
        "creature": row["creature"],
        "difficulty": row["difficulty"],
        "kills": row["kills"],
        "killsRequired": row["kills_required"],
        "killsDone": None,
        "minutes": minutes,
        "rewardXp": row["reward_xp"],
        "xpPerHour": row["xp_per_hour"],
        "completed": bool(row["completed"]),
        "monsters": monsters,
        "note": shown_note(row["creature"], monsters, minutes, row["note"], row["kills"]),
        "images": json.loads(row["images"] or "[]"),
        "createdAt": (row["created_at"] or "").replace(" ", "T"),
        "owns": True,
    }


def all_runs(conn):
    rows = conn.execute(
        "SELECT * FROM runs ORDER BY REPLACE(created_at, 'T', ' ') DESC, id DESC"
    ).fetchall()
    return [run_from_row(row) for row in rows]


def runs_named(conn, creature):
    if not creature:
        return []
    rows = conn.execute(
        "SELECT * FROM runs WHERE creature = ? COLLATE NOCASE ORDER BY REPLACE(created_at, 'T', ' ') DESC, id DESC",
        (creature,),
    ).fetchall()
    return [run_from_row(row) for row in rows]


def known_names(conn):
    rows = conn.execute(
        "SELECT creature, COUNT(*) AS n, MAX(REPLACE(created_at, 'T', ' ')) AS latest FROM runs GROUP BY creature COLLATE NOCASE"
    ).fetchall()
    return [{"creature": row["creature"], "n": row["n"], "latest": row["latest"]} for row in rows]


def resolve_name(conn, creature):
    creature = normalize_name(creature or "")
    if not creature:
        return None, None
    names = known_names(conn)
    for item in names:
        if item["creature"].casefold() == creature.casefold():
            return item["creature"], None
    best = None
    best_dist = 99
    for item in names:
        if not close_enough(creature, item["creature"]):
            continue
        dist = levenshtein(creature, item["creature"])
        if dist < best_dist:
            best = item["creature"]
            best_dist = dist
    if best:
        return best, creature
    return creature, None


def kills_in(run, name):
    if not name:
        return None
    key = name.casefold()
    if (run.get("creature") or "").casefold() == key and run.get("kills"):
        return run["kills"]
    for monster in run.get("monsters") or []:
        if (monster.get("name") or "").casefold() == key and monster.get("kills"):
            return monster["kills"]
    return None


def project(runs, task_kills=None, kills_done=None, reward_xp=None):
    pace = [run for run in runs if (run.get("minutes") or 0) > 0 and (run.get("kills") or 0) > 0]
    if task_kills is None:
        for run in runs:
            if run.get("killsRequired"):
                task_kills = run["killsRequired"]
                break
    if reward_xp is None:
        for run in runs:
            if run.get("rewardXp"):
                reward_xp = run["rewardXp"]
                break
    result = {
        "known": bool(runs),
        "samples": len(pace),
        "perHour": None,
        "huntMinutes": None,
        "huntKills": None,
        "xpPerHour": None,
        "estMinutes": None,
        "remainingMinutes": None,
        "rewardXpPerHour": None,
        "taskKills": task_kills,
        "killsDone": None,
        "rewardXp": reward_xp,
        "spread": None,
    }
    if not pace:
        return result
    hunt_kills = sum(run["kills"] for run in pace)
    hunt_minutes = sum(run["minutes"] for run in pace)
    result["huntKills"] = hunt_kills
    result["huntMinutes"] = hunt_minutes
    result["perHour"] = hunt_kills / float(hunt_minutes) * 60.0
    rated = [run for run in pace if run.get("xpPerHour")]
    if rated:
        weight = sum(run["minutes"] for run in rated)
        result["xpPerHour"] = sum(run["xpPerHour"] * run["minutes"] for run in rated) / float(weight)
    if task_kills and hunt_kills:
        result["estMinutes"] = task_kills * hunt_minutes / float(hunt_kills)
        if reward_xp and result["estMinutes"]:
            result["rewardXpPerHour"] = reward_xp / result["estMinutes"] * 60.0
        if len(pace) >= 2:
            projections = [
                task_kills * run["minutes"] / float(run["kills"]) for run in pace
            ]
            low, high = min(projections), max(projections)
            if high - low >= 2:
                result["spread"] = [low, high]
    return result


def creature_payload(conn):
    runs = all_runs(conn)
    order = []
    seen = set()

    def add(name):
        if not name:
            return
        key = name.casefold()
        if key in seen:
            return
        seen.add(key)
        order.append(name)

    for run in runs:
        add(run.get("creature"))
    for run in runs:
        if not run.get("minutes"):
            continue
        for monster in run.get("monsters") or []:
            if monster.get("kills"):
                add(monster.get("name"))

    items = []
    for name in order:
        key = name.casefold()
        samples = []
        views = []
        latest = ""
        difficulty = None
        for run in runs:
            owns = (run.get("creature") or "").casefold() == key
            got = kills_in(run, name)
            if not owns and not got:
                continue
            if owns:
                latest = max(latest, run.get("createdAt") or "")
                if run.get("difficulty"):
                    difficulty = run["difficulty"]
            elif got:
                latest = max(latest, run.get("createdAt") or "")
            view = dict(run)
            view["paceKills"] = got
            view["owns"] = owns
            if not owns:
                view["killsRequired"] = None
                view["killsDone"] = None
                view["rewardXp"] = None
                view["difficulty"] = None
            views.append(view)
            if got and run.get("minutes"):
                samples.append(
                    {
                        "minutes": run["minutes"],
                        "kills": got,
                        "xpPerHour": run.get("xpPerHour"),
                        "killsRequired": run.get("killsRequired") if owns else None,
                        "rewardXp": run.get("rewardXp") if owns else None,
                        "killsDone": None,
                    }
                )
        summary = project(samples)
        items.append(
            {
                "creature": name,
                "difficulty": difficulty,
                "latest": latest,
                "summary": summary,
                "runs": views,
            }
        )
    items.sort(key=lambda item: item["latest"], reverse=True)
    items.sort(key=lambda item: 0 if item["summary"].get("taskKills") else 1)
    return items


def number(value, places=None):
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return None
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None
    if parsed < 0 or parsed > 1e15:
        return None
    if places == 0:
        return int(round(parsed))
    return parsed


def clean_run(body):
    creature = normalize_name(body.get("creature") or "")
    if not creature or len(creature) > 80:
        raise ValueError("Enter a creature name.")
    monsters = body.get("monsters") or []
    if not isinstance(monsters, list):
        monsters = []
    clean_monsters = []
    for monster in monsters:
        if not isinstance(monster, dict):
            continue
        name = normalize_name(monster.get("name") or "")
        monster_kills = number(monster.get("kills"), 0)
        if name and monster_kills:
            clean_monsters.append({"name": name, "kills": monster_kills})
    kills = number(body.get("kills"), 0)
    kills_required = number(body.get("killsRequired"), 0)
    kills_done = number(body.get("killsDone"), 0)
    completed = bool(
        kills_required and kills_done is not None and kills_done >= kills_required
    )
    minutes = number(body.get("minutes"))
    if minutes is not None and minutes > 24 * 60:
        raise ValueError("Session time looks too long.")
    typed = (body.get("note") or "").strip()
    previous_notes = auto_note_values(creature, clean_monsters, minutes)
    apply_creature_kills(creature, clean_monsters, kills)
    generated = side_note(creature, clean_monsters, minutes)
    if typed and typed not in previous_notes and typed != generated:
        note = typed
    else:
        note = generated
    images = body.get("images") or []
    if not isinstance(images, list):
        images = []
    images = [img for img in images if isinstance(img, str) and img.startswith("/media/")]
    return {
        "creature": creature,
        "difficulty": (body.get("difficulty") or "").strip() or None,
        "kills": kills,
        "kills_required": kills_required,
        "kills_done": kills_done,
        "minutes": minutes,
        "reward_xp": number(body.get("rewardXp"), 0),
        "xp_per_hour": number(body.get("xpPerHour"), 0),
        "completed": 1 if completed else 0,
        "monsters": json.dumps(clean_monsters),
        "note": note,
        "images": json.dumps(images[:8]),
    }


def duplicate_of(runs, fields):
    minutes = fields["minutes"]
    kills = fields["kills"]
    if minutes and kills:
        for run in runs:
            if run.get("kills") == kills and run.get("minutes") is not None:
                if abs(run["minutes"] - minutes) < 0.51:
                    return run
    return None


def ocr_file(path):
    if not OCR_BIN.exists():
        raise RuntimeError("Photo reader is not built. Double-click start.command once.")
    proc = subprocess.run(
        [str(OCR_BIN), str(path)],
        capture_output=True,
        timeout=60,
    )
    if proc.returncode != 0:
        message = proc.stderr.decode("utf-8", "replace").strip() or "Could not read that photo."
        raise RuntimeError(message[:240])
    return json.loads(proc.stdout.decode("utf-8"))


def read_photos(files):
    parsed = []
    for filename, data in files:
        stored = None
        src = None
        try:
            fd, src_name = tempfile.mkstemp(prefix="bounty-", suffix=Path(filename).suffix or ".img")
            os.close(fd)
            src = Path(src_name)
            src.write_bytes(data)
            stored = store_jpeg_file(src)
            if not stored:
                parsed.append(
                    {
                        "kind": "unknown",
                        "creature": None,
                        "warnings": ["Couldn't open %s." % filename],
                        "images": [],
                        "monsters": [],
                    }
                )
                continue
            url, jpeg_path = stored
            tokens = ocr_file(jpeg_path)
            item = parse_tokens(tokens.get("tokens") or [])
            item.pop("_lines", None)
            item["images"] = [url]
            parsed.append(item)
        finally:
            if src and src.exists():
                src.unlink()
    cards = combine(parsed)
    conn = connect()
    try:
        decorated = [decorate(conn, card) for card in cards]
    finally:
        conn.close()
    return decorated


def decorate(conn, card):
    original = card.get("creature")
    applied, renamed_from = resolve_name(conn, original)
    if renamed_from and applied:
        card["renamedFrom"] = original
        card["creature"] = applied
        matched = None
        for monster in card.get("monsters") or []:
            if monster["name"].casefold() == applied.casefold() or close_enough(
                applied, monster["name"]
            ):
                matched = monster["kills"]
                break
        if matched:
            card["kills"] = matched
    elif applied:
        card["creature"] = applied
    runs = runs_named(conn, card.get("creature"))
    card["estimate"] = project(
        runs,
        card.get("killsRequired"),
        card.get("killsDone"),
        card.get("rewardXp"),
    )
    card["alreadyLogged"] = duplicate_of(
        runs,
        {
            "minutes": card.get("minutes"),
            "kills": card.get("kills"),
            "kills_required": card.get("killsRequired"),
            "reward_xp": card.get("rewardXp"),
        },
    ) is not None
    if (
        not card["alreadyLogged"]
        and not card.get("minutes")
        and card.get("killsRequired")
    ):
        for run in runs:
            if run.get("killsRequired") == card.get("killsRequired") and run.get(
                "rewardXp"
            ) == card.get("rewardXp"):
                card["alreadyLogged"] = True
                break
    card.pop("_lines", None)
    return card


def parse_multipart(content_type, body):
    match = re.search(r'boundary=(?:"([^"]+)"|([^;]+))', content_type or "")
    if not match:
        raise ValueError("Upload the photos as files.")
    boundary = (match.group(1) or match.group(2)).strip().encode("utf-8", "replace")
    files = []
    for part in body.split(b"--" + boundary):
        if part.startswith(b"\r\n"):
            part = part[2:]
        if part.startswith(b"--") or not part.strip(b"\r\n"):
            continue
        head, sep, data = part.partition(b"\r\n\r\n")
        if not sep:
            continue
        if data.endswith(b"\r\n"):
            data = data[:-2]
        header = head.decode("utf-8", "replace")
        found = re.search(r'filename="([^"]*)"', header)
        if not found or not found.group(1) or not data:
            continue
        files.append((found.group(1), data))
    return files


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        return

    def send_json(self, code, payload):
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > MAX_BODY:
            raise ValueError("That upload is too large.")
        raw = self.rfile.read(length) if length else b""
        if not raw:
            return {}
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        if path in ("/", "/index.html"):
            return self.file(STATIC / "index.html", "text/html; charset=utf-8")
        if path.startswith("/static/"):
            return self.static_file(path[len("/static/") :])
        if re.fullmatch(r"/[A-Za-z0-9][A-Za-z0-9._-]*", path):
            return self.static_file(path[1:])
        if path.startswith("/media/"):
            name = path[len("/media/") :]
            if not re.fullmatch(r"[a-f0-9]{40}\.jpg", name):
                self.send_error(404)
                return
            return self.file(MEDIA / name, "image/jpeg")
        if path == "/api/creatures":
            conn = connect()
            try:
                self.send_json(200, {"creatures": creature_payload(conn)})
            finally:
                conn.close()
            return
        if path == "/api/estimate":
            query = self.path.split("?", 1)[1] if "?" in self.path else ""
            params = {}
            for bit in query.split("&"):
                if "=" in bit:
                    key, value = bit.split("=", 1)
                    params[key] = json_unescape(value)
            conn = connect()
            try:
                applied, renamed = resolve_name(conn, params.get("creature"))
                runs = runs_named(conn, applied)
                summary = project(
                    runs,
                    number(params.get("kills"), 0),
                    number(params.get("done"), 0),
                    number(params.get("reward"), 0),
                )
                self.send_json(
                    200,
                    {
                        "creature": applied,
                        "renamedFrom": renamed,
                        "estimate": summary,
                    },
                )
            finally:
                conn.close()
            return
        self.send_error(404)

    def static_file(self, name):
        target = (STATIC / name).resolve()
        static_root = STATIC.resolve()
        if target != static_root and static_root not in target.parents:
            self.send_error(404)
            return
        kind = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        return self.file(target, kind)

    def file(self, path, content_type):
        if not path.exists() or not path.is_file():
            self.send_error(404)
            return
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        try:
            if path == "/api/read":
                length = int(self.headers.get("Content-Length") or 0)
                if length > MAX_BODY:
                    self.send_json(413, {"error": "Those photos are too large."})
                    return
                body = self.rfile.read(length)
                files = parse_multipart(self.headers.get("Content-Type"), body)
                if not files:
                    self.send_json(400, {"error": "Choose at least one photo."})
                    return
                if len(files) > 8:
                    self.send_json(400, {"error": "Upload up to 8 photos at a time."})
                    return
                self.send_json(200, {"cards": read_photos(files)})
                return
            if path == "/api/runs":
                fields = clean_run(self.read_json())
                conn = connect()
                try:
                    existing = runs_named(conn, fields["creature"])
                    dup = duplicate_of(existing, fields)
                    if dup:
                        self.send_json(200, {"ok": True, "duplicate": True, "id": dup["id"]})
                        return
                    cur = conn.execute(
                        """
                        INSERT INTO runs (
                            creature, difficulty, kills, kills_required, kills_done,
                            minutes, reward_xp, xp_per_hour, completed, monsters,
                            note, images
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            fields["creature"],
                            fields["difficulty"],
                            fields["kills"],
                            fields["kills_required"],
                            fields["kills_done"],
                            fields["minutes"],
                            fields["reward_xp"],
                            fields["xp_per_hour"],
                            fields["completed"],
                            fields["monsters"],
                            fields["note"],
                            fields["images"],
                        ),
                    )
                    conn.commit()
                    self.send_json(200, {"ok": True, "id": cur.lastrowid, "creature": fields["creature"]})
                finally:
                    conn.close()
                return
        except ValueError as exc:
            self.send_json(400, {"error": str(exc)})
            return
        except Exception as exc:
            self.send_json(500, {"error": str(exc)})
            return
        self.send_error(404)

    def do_PUT(self):
        match = re.fullmatch(r"/api/runs/(\d+)", self.path.split("?", 1)[0])
        if not match:
            self.send_error(404)
            return
        try:
            fields = clean_run(self.read_json())
        except ValueError as exc:
            self.send_json(400, {"error": str(exc)})
            return
        conn = connect()
        try:
            found = conn.execute("SELECT id FROM runs WHERE id = ?", (match.group(1),)).fetchone()
            if not found:
                self.send_json(404, {"error": "That hunt is gone."})
                return
            conn.execute(
                """
                UPDATE runs SET
                    creature = ?, difficulty = ?, kills = ?, kills_required = ?,
                    kills_done = ?, minutes = ?, reward_xp = ?, xp_per_hour = ?,
                    completed = ?, monsters = ?, note = ?, images = ?
                WHERE id = ?
                """,
                (
                    fields["creature"],
                    fields["difficulty"],
                    fields["kills"],
                    fields["kills_required"],
                    fields["kills_done"],
                    fields["minutes"],
                    fields["reward_xp"],
                    fields["xp_per_hour"],
                    fields["completed"],
                    fields["monsters"],
                    fields["note"],
                    fields["images"],
                    match.group(1),
                ),
            )
            conn.commit()
            self.send_json(200, {"ok": True, "creature": fields["creature"]})
        finally:
            conn.close()

    def do_DELETE(self):
        match = re.fullmatch(r"/api/runs/(\d+)", self.path.split("?", 1)[0])
        if not match:
            self.send_error(404)
            return
        conn = connect()
        try:
            conn.execute("DELETE FROM runs WHERE id = ?", (match.group(1),))
            conn.commit()
            self.send_json(200, {"ok": True})
        finally:
            conn.close()


def json_unescape(value):
    from urllib.parse import unquote_plus

    return unquote_plus(value)


def main():
    init_db()
    start = 8741
    if "--port" in sys.argv:
        start = int(sys.argv[sys.argv.index("--port") + 1])
    server = None
    port = start
    for candidate in range(start, start + 20):
        try:
            server = ThreadingHTTPServer(("127.0.0.1", candidate), Handler)
            port = candidate
            break
        except OSError:
            continue
    if server is None:
        raise SystemExit("No free port starting at %d" % start)
    url = "http://127.0.0.1:%d/" % port
    print("Bounty Wiki is at %s" % url)
    print("Leave this window open. Your log is in the data folder.")
    if "--open" in sys.argv:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
