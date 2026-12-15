# -*- coding: utf-8 -*-
"""Read a Tibia / RubinOT weekly-task photo or hunt analyser photo."""

from __future__ import print_function

import re

DIFFICULTIES = ("beginner", "novice", "adept", "expert", "master", "elite")

CHROME = (
    "preferred",
    "weekly",
    "reroll",
    "reward",
    "bounty",
    "talisman",
    "leech",
    "more loot",
    "current:",
    "upgrade",
    "linked",
    "difficulty",
    "claim",
    "set up",
    "analyser",
    "analyzer",
    "session",
    "rubin",
    "quest tracker",
    "xp gain",
    "killed",
    "looted",
    "impact",
    "supplies",
    "balance",
    "damage",
    "healing",
    "life leech",
    "input analyser",
)

LOOT_WORDS = (
    "shard",
    "coin",
    "mushroom",
    "shield",
    "dagger",
    "pearl",
    "imbuement",
    "splinter",
    "splint",
    "gem",
    "bone",
    "platinum",
    "crystal",
    "ancient",
    "assassin",
    "blank",
    "broken",
    "pelvis",
)

NUM = re.compile(r"\d{1,3}(?:[,.]\d{3})+[kK]?|\d+[kK]")
KILL_FRAC = re.compile(r"(\d[\d.,]*)\s*/\s*(\d[\d.,]*)\s*k[a-z]{2,6}", re.I)
TIME = re.compile(r"(\d{1,2}):(\d{2})")
MONSTER = re.compile(
    r"(\d+)\s*[xXkKN\u00d7\u2715]\s*([0-9]?[A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*){0,3})"
)
SMALL_WORDS = {"of", "the", "and"}


def normalize_name(name):
    name = (name or "").translate(str.maketrans("5018", "SOIB"))
    name = re.sub(r"\s+", " ", name).strip(" .-|:")
    name = re.sub(r"\b1ks\b", "Iks", name, flags=re.I)
    parts = []
    for i, word in enumerate(name.split(" ")):
        if not word:
            continue
        low = word.casefold()
        if i and low in SMALL_WORDS:
            parts.append(low)
        else:
            parts.append(word[:1].upper() + word[1:].lower())
    return " ".join(parts)


def levenshtein(a, b):
    a = (a or "").casefold()
    b = (b or "").casefold()
    if a == b:
        return 0
    if not a or not b:
        return max(len(a), len(b))
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            ins = cur[-1] + 1
            delete = prev[j] + 1
            sub = prev[j - 1] + (ca != cb)
            cur.append(min(ins, delete, sub))
        prev = cur
    return prev[-1]


def close_enough(a, b):
    if not a or not b:
        return False
    if a.casefold() == b.casefold():
        return True
    dist = levenshtein(a, b)
    n = max(len(a), len(b))
    if n < 4:
        return False
    if dist == 1:
        return True
    return dist == 2 and n >= 6


def parse_number(raw):
    if raw is None:
        return None
    text = str(raw).strip().replace(" ", "")
    if not text:
        return None
    kilo = text[-1] in "kK"
    if kilo:
        text = text[:-1]
    if re.fullmatch(r"\d{1,3}([.,]\d{3})+", text):
        text = text.replace(",", "").replace(".", "")
    else:
        text = text.replace(",", "")
        if text.count(".") > 0 and re.fullmatch(r"\d{1,3}(\.\d{3})+", text):
            text = text.replace(".", "")
    if not text.isdigit():
        return None
    value = int(text)
    if kilo:
        value *= 1000
    return value


def group_lines(tokens):
    kept = []
    for token in tokens or []:
        if token.get("conf", 1) < 0.2:
            continue
        y = token.get("y", 0)
        if y < -0.05 or y > 1.05:
            continue
        kept.append(token)
    kept.sort(key=lambda token: (token["y"], token["x"]))
    lines = []
    for token in kept:
        if lines and abs(token["y"] - lines[-1]["y"]) <= 0.014:
            lines[-1]["tokens"].append(token)
        else:
            lines.append({"y": token["y"], "tokens": [token]})
    for line in lines:
        line["tokens"].sort(key=lambda token: token["x"])
        line["text"] = " ".join(token["text"] for token in line["tokens"]).strip()
    return lines


def _is_chrome(text):
    low = text.lower()
    if any(key in low for key in CHROME):
        return True
    return low.strip(" .:") in DIFFICULTIES


def _numbers(text):
    found = []
    for match in NUM.findall(text or ""):
        value = parse_number(match)
        if value is not None:
            found.append(value)
    return found


def _minutes(lines):
    session_y = None
    for line in lines:
        if "session" in line["text"].lower():
            session_y = line["y"]
            break
    best = None
    best_dist = 99
    for line in lines:
        match = TIME.search(line["text"])
        if not match:
            continue
        hours = int(match.group(1))
        mins = int(match.group(2))
        if hours > 12 or mins > 59:
            continue
        total = hours * 60 + mins
        if total <= 0 or total > 12 * 60:
            continue
        dist = abs(line["y"] - session_y) if session_y is not None else 0.2
        if dist < best_dist:
            best = total
            best_dist = dist
    if session_y is not None and best_dist > 0.08:
        return None
    return best


def _monsters(lines):
    start = None
    end = len(lines)
    for i, line in enumerate(lines):
        low = line["text"].lower()
        if start is None and ("killed monster" in low or "monsters" in low):
            start = i
        elif start is not None and (
            "looted" in low
            or "lonted" in low
            or "item" in low
            or "impact" in low
            or "input analyser" in low
        ):
            end = i
            break
    region = lines[start:end] if start is not None else []
    found = []
    for line in region:
        for match in MONSTER.finditer(line["text"]):
            name = normalize_name(match.group(2))
            if len(name) < 3:
                continue
            if any(word in name.casefold() for word in LOOT_WORDS):
                continue
            kills = int(match.group(1))
            if kills <= 0:
                continue
            found.append({"name": name, "kills": kills})
    by_name = {}
    for monster in found:
        prev = by_name.get(monster["name"].casefold())
        if prev is None or monster["kills"] > prev["kills"]:
            by_name[monster["name"].casefold()] = monster
    return sorted(by_name.values(), key=lambda monster: -monster["kills"])


def _task_creature(lines, kill_index):
    for line in reversed(lines[:kill_index]):
        text = line["text"].strip()
        if not text or _is_chrome(text):
            continue
        if KILL_FRAC.search(text):
            continue
        letters = sum(ch.isalpha() for ch in text)
        if letters < 3:
            continue
        if NUM.search(text) and letters < 5:
            continue
        return normalize_name(text)
    return None


def _difficulty(lines):
    for line in lines:
        for word in re.split(r"[^A-Za-z]+", line["text"]):
            if word.casefold() in DIFFICULTIES:
                return word[:1].upper() + word[1:].lower()
    return None


def _kills_of(creature, monsters):
    if not creature:
        return None
    for monster in monsters:
        if monster["name"].casefold() == creature.casefold():
            return monster["kills"]
    for monster in monsters:
        if close_enough(creature, monster["name"]):
            return monster["kills"]
    return None


def _reward(lines):
    best = None
    for line in lines:
        low = line["text"].lower()
        if any(
            key in low
            for key in (
                "analyser",
                "analyzer",
                "gain",
                "/h",
                "damage",
                "heal",
                "loot",
                "session",
                "kill",
            )
        ):
            continue
        for match in re.finditer(r"(\d[\d.,]*)\s*XP\b", line["text"], re.I):
            value = parse_number(match.group(1))
            if value is not None and value >= 10000 and (best is None or value > best):
                best = value
    return best


def _xp_fields(lines):
    raw_gain = None
    xp_gain = None
    raw_rate = None
    xp_rate = None
    raw_rate_index = None
    for index, line in enumerate(lines):
        low = line["text"].lower()
        compact = low.replace(" ", "")
        nums = _numbers(line["text"])
        if "xp" not in low or not nums:
            if raw_rate_index is None and "xp" in low and "/h" in compact and "raw" in low:
                raw_rate_index = index
            continue
        value = nums[-1]
        is_raw = "raw" in low
        is_rate = "/h" in compact
        is_gain = "gain" in low
        if is_raw and is_rate:
            raw_rate = value
            raw_rate_index = index
        elif is_raw and is_gain:
            raw_gain = value
        elif is_rate and not is_raw:
            xp_rate = value
        elif is_gain and not is_raw:
            xp_gain = value
    if xp_rate is None and raw_rate_index is not None:
        for line in lines[raw_rate_index + 1 : raw_rate_index + 4]:
            low = line["text"].lower()
            if "loot" in low or "supplies" in low or "balance" in low:
                break
            nums = _numbers(line["text"])
            if nums and "damage" not in low and "heal" not in low:
                xp_rate = nums[-1]
                break
    return raw_gain, xp_gain, raw_rate, xp_rate


def parse_tokens(tokens):
    lines = group_lines(tokens)
    texts = [line["text"] for line in lines]

    kill_index = None
    kills_done = None
    kills_required = None
    for i, line in enumerate(lines):
        match = KILL_FRAC.search(line["text"])
        if match:
            kill_index = i
            kills_done = parse_number(match.group(1))
            kills_required = parse_number(match.group(2))
            break

    reward = _reward(lines)
    creature = _task_creature(lines, kill_index) if kill_index is not None else None
    monsters = _monsters(lines)
    minutes = _minutes(lines)
    raw_gain, xp_gain, raw_rate, xp_rate = _xp_fields(lines)

    estimated = False
    warnings = []
    if xp_rate is None and raw_rate and xp_gain and raw_gain:
        ratio = float(xp_gain) / float(raw_gain)
        if 1.05 <= ratio <= 2.6:
            xp_rate = int(round(raw_rate * ratio))
            estimated = True
            warnings.append(
                "XP/h was worked out from the raw and boosted totals. The analyser figure itself did not read cleanly."
            )

    is_task = kill_index is not None
    is_hunt = bool(monsters) or (
        minutes is not None and (xp_rate is not None or raw_rate is not None)
    )
    if is_task and is_hunt:
        kind = "both"
    elif is_task:
        kind = "task"
    elif is_hunt:
        kind = "hunt"
    else:
        kind = "unknown"
        warnings.append("This photo did not look like a task or a hunt analyser.")

    if kind in ("hunt", "both") and not creature and monsters:
        creature = monsters[0]["name"]

    kills = _kills_of(creature, monsters)
    if kills is None and kind == "hunt" and monsters:
        kills = monsters[0]["kills"]
        creature = monsters[0]["name"]

    completed = (
        kills_done is not None
        and kills_required is not None
        and kills_done >= kills_required
    )

    if kind == "task" and not creature:
        warnings.append("Couldn't read the creature name.")
    if kind in ("hunt", "both") and minutes is None:
        warnings.append("Couldn't read the session time.")

    return {
        "kind": kind,
        "creature": creature,
        "difficulty": _difficulty(lines),
        "kills": kills,
        "killsRequired": kills_required,
        "killsDone": kills_done,
        "minutes": minutes,
        "rewardXp": reward,
        "xpPerHour": xp_rate,
        "xpPerHourEstimated": estimated,
        "rawXpPerHour": raw_rate,
        "xpGain": xp_gain,
        "rawXpGain": raw_gain,
        "completed": completed,
        "monsters": monsters,
        "warnings": warnings,
        "_lines": texts,
    }


def combine(parses):
    """Pair a task photo with a hunt photo of the same creature."""
    hunts = []
    tasks = []
    cards = []
    for item in parses:
        kind = item.get("kind")
        if kind == "both":
            cards.append(dict(item))
        elif kind == "task":
            tasks.append(item)
        elif kind == "hunt":
            hunts.append(item)
        else:
            cards.append(dict(item))

    used = set()
    for task in tasks:
        match = None
        for index, hunt in enumerate(hunts):
            if index in used:
                continue
            names = [monster["name"] for monster in hunt.get("monsters") or []]
            if task.get("creature") and any(
                close_enough(task["creature"], name) for name in names
            ):
                match = (index, hunt)
                break
        card = dict(task)
        card["warnings"] = list(task.get("warnings") or [])
        if match:
            index, hunt = match
            used.add(index)
            card["kind"] = "both"
            card["minutes"] = hunt.get("minutes")
            card["xpPerHour"] = hunt.get("xpPerHour")
            card["xpPerHourEstimated"] = hunt.get("xpPerHourEstimated") or False
            card["rawXpPerHour"] = hunt.get("rawXpPerHour")
            card["xpGain"] = hunt.get("xpGain")
            card["rawXpGain"] = hunt.get("rawXpGain")
            card["monsters"] = hunt.get("monsters") or []
            card["kills"] = _kills_of(card.get("creature"), card["monsters"])
            card["warnings"].extend(hunt.get("warnings") or [])
            card["images"] = list(task.get("images") or []) + list(hunt.get("images") or [])
        cards.append(card)

    for index, hunt in enumerate(hunts):
        if index not in used:
            cards.append(dict(hunt))
    for card in cards:
        card.pop("_lines", None)
    return cards


if __name__ == "__main__":
    import glob
    import json
    import os

    folder = os.path.join(os.path.dirname(__file__), "..", ".ocr", "json")
    for path in sorted(glob.glob(os.path.join(folder, "*.json"))):
        data = json.load(open(path))
        parsed = parse_tokens(data["tokens"])
        print(
            os.path.basename(path),
            parsed["kind"],
            parsed["creature"],
            "kills",
            parsed["kills"],
            "task",
            parsed["killsDone"],
            "/",
            parsed["killsRequired"],
            "min",
            parsed["minutes"],
            "xp/h",
            parsed["xpPerHour"],
            "est" if parsed["xpPerHourEstimated"] else "",
            "reward",
            parsed["rewardXp"],
            "monsters",
            parsed["monsters"],
            "warn",
            parsed["warnings"],
        )
