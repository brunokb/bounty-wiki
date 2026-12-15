var BountyRead = (function () {
  var DIFFICULTIES = ["beginner", "novice", "adept", "expert", "master", "elite"];
  var CHROME = [
    "preferred", "weekly", "reroll", "reward", "bounty", "talisman", "leech",
    "more loot", "current:", "upgrade", "linked", "difficulty", "claim", "set up",
    "analyser", "analyzer", "session", "rubin", "quest tracker", "xp gain",
    "killed", "looted", "impact", "supplies", "balance", "damage", "healing",
    "life leech", "input analyser"
  ];
  var LOOT_WORDS = [
    "shard", "coin", "mushroom", "shield", "dagger", "pearl", "imbuement",
    "splinter", "splint", "gem", "bone", "platinum", "crystal", "ancient",
    "assassin", "blank", "broken", "pelvis"
  ];
  var SMALL_WORDS = { of: true, the: true, and: true };
  var servicePromise = null;
  var heicPromise = null;

  function normalizeName(name) {
    name = String(name || "").replace(/[5018]/g, function (ch) {
      return { "5": "S", "0": "O", "1": "I", "8": "B" }[ch];
    });
    name = name.replace(/\s+/g, " ").replace(/^[ .|:-]+|[ .|:-]+$/g, "");
    name = name.replace(/\b1ks\b/ig, "Iks");
    var parts = [];
    name.split(" ").forEach(function (word, i) {
      if (!word) return;
      var low = word.toLowerCase();
      if (i && SMALL_WORDS[low]) parts.push(low);
      else parts.push(word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
    });
    return parts.join(" ");
  }

  function levenshtein(a, b) {
    a = (a || "").toLowerCase();
    b = (b || "").toLowerCase();
    if (a === b) return 0;
    if (!a || !b) return Math.max(a.length, b.length);
    var prev = [];
    var j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var cur = [i];
      var ca = a.charAt(i - 1);
      for (j = 1; j <= b.length; j++) {
        var cb = b.charAt(j - 1);
        var ins = cur[cur.length - 1] + 1;
        var del = prev[j] + 1;
        var sub = prev[j - 1] + (ca === cb ? 0 : 1);
        cur.push(Math.min(ins, del, sub));
      }
      prev = cur;
    }
    return prev[prev.length - 1];
  }

  function closeEnough(a, b) {
    if (!a || !b) return false;
    if (a.toLowerCase() === b.toLowerCase()) return true;
    var dist = levenshtein(a, b);
    var n = Math.max(a.length, b.length);
    if (n < 4) return false;
    if (dist === 1) return true;
    return dist === 2 && n >= 6;
  }

  function parseNumber(raw) {
    if (raw == null) return null;
    var text = String(raw).trim().replace(/ /g, "");
    if (!text) return null;
    var kilo = text.slice(-1) === "k" || text.slice(-1) === "K";
    if (kilo) text = text.slice(0, -1);
    if (/^\d{1,3}([.,]\d{3})+$/.test(text)) text = text.replace(/[.,]/g, "");
    else {
      text = text.replace(/,/g, "");
      if (text.indexOf(".") !== -1 && /^\d{1,3}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, "");
    }
    if (!/^\d+$/.test(text)) return null;
    var value = parseInt(text, 10);
    if (kilo) value *= 1000;
    return value;
  }

  function groupLines(tokens) {
    var kept = [];
    (tokens || []).forEach(function (token) {
      if ((token.conf == null ? 1 : token.conf) < 0.2) return;
      var y = token.y || 0;
      if (y < -0.05 || y > 1.05) return;
      kept.push(token);
    });
    kept.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    var lines = [];
    kept.forEach(function (token) {
      if (lines.length && Math.abs(token.y - lines[lines.length - 1].y) <= 0.014) {
        lines[lines.length - 1].tokens.push(token);
      } else {
        lines.push({ y: token.y, tokens: [token] });
      }
    });
    lines.forEach(function (line) {
      line.tokens.sort(function (a, b) { return a.x - b.x; });
      line.text = line.tokens.map(function (token) { return token.text; }).join(" ").trim();
    });
    return lines;
  }

  function isChrome(text) {
    var low = text.toLowerCase();
    for (var i = 0; i < CHROME.length; i++) {
      if (low.indexOf(CHROME[i]) !== -1) return true;
    }
    return DIFFICULTIES.indexOf(low.replace(/^[ .|:-]+|[ .|:-]+$/g, "")) !== -1;
  }

  function numbersIn(text) {
    var re = /\d{1,3}(?:[,.]\d{3})+[kK]?|\d+[kK]/g;
    var found = [];
    var match;
    while ((match = re.exec(text || ""))) {
      var value = parseNumber(match[0]);
      if (value != null) found.push(value);
    }
    return found;
  }

  function minutesOf(lines) {
    var sessionY = null;
    var i;
    for (i = 0; i < lines.length; i++) {
      if (lines[i].text.toLowerCase().indexOf("session") !== -1) {
        sessionY = lines[i].y;
        break;
      }
    }
    var best = null;
    var bestDist = 99;
    for (i = 0; i < lines.length; i++) {
      var match = /(\d{1,2}):(\d{2})/.exec(lines[i].text);
      if (!match) continue;
      var hours = parseInt(match[1], 10);
      var mins = parseInt(match[2], 10);
      if (hours > 12 || mins > 59) continue;
      var total = hours * 60 + mins;
      if (total <= 0 || total > 12 * 60) continue;
      var dist = sessionY != null ? Math.abs(lines[i].y - sessionY) : 0.2;
      if (dist < bestDist) {
        best = total;
        bestDist = dist;
      }
    }
    if (sessionY != null && bestDist > 0.08) return null;
    return best;
  }

  function monstersOf(lines) {
    var start = null;
    var end = lines.length;
    var i;
    for (i = 0; i < lines.length; i++) {
      var low = lines[i].text.toLowerCase();
      if (start == null && (low.indexOf("killed monster") !== -1 || low.indexOf("monsters") !== -1)) start = i;
      else if (start != null && (low.indexOf("looted") !== -1 || low.indexOf("lonted") !== -1 || low.indexOf("item") !== -1 || low.indexOf("impact") !== -1 || low.indexOf("input analyser") !== -1)) {
        end = i;
        break;
      }
    }
    var region = start != null ? lines.slice(start, end) : [];
    var found = [];
    var monsterRe = /(\d+)\s*[xXkKN\u00d7\u2715]\s*([0-9]?[A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*){0,3})/g;
    region.forEach(function (line) {
      monsterRe.lastIndex = 0;
      var match;
      while ((match = monsterRe.exec(line.text))) {
        var name = normalizeName(match[2]);
        if (name.length < 3) continue;
        var lowName = name.toLowerCase();
        var loot = false;
        for (var w = 0; w < LOOT_WORDS.length; w++) {
          if (lowName.indexOf(LOOT_WORDS[w]) !== -1) loot = true;
        }
        if (loot) continue;
        var kills = parseInt(match[1], 10);
        if (kills <= 0) continue;
        found.push({ name: name, kills: kills });
      }
    });
    var byName = {};
    found.forEach(function (monster) {
      var prev = byName[monster.name.toLowerCase()];
      if (!prev || monster.kills > prev.kills) byName[monster.name.toLowerCase()] = monster;
    });
    return Object.keys(byName).map(function (key) { return byName[key]; }).sort(function (a, b) { return b.kills - a.kills; });
  }

  function taskCreature(lines, killIndex) {
    var slice = lines.slice(0, killIndex);
    for (var i = slice.length - 1; i >= 0; i--) {
      var text = slice[i].text.trim();
      if (!text || isChrome(text)) continue;
      if (/(\d[\d.,]*)\s*\/\s*(\d[\d.,]*)\s*k[a-z]{2,6}/i.test(text)) continue;
      var letters = (text.match(/[A-Za-z]/g) || []).length;
      if (letters < 3) continue;
      if (/\d{1,3}(?:[,.]\d{3})+[kK]?|\d+[kK]/.test(text) && letters < 5) continue;
      return normalizeName(text);
    }
    return null;
  }

  function difficultyOf(lines) {
    for (var i = 0; i < lines.length; i++) {
      var words = lines[i].text.split(/[^A-Za-z]+/);
      for (var w = 0; w < words.length; w++) {
        if (DIFFICULTIES.indexOf(words[w].toLowerCase()) !== -1) {
          return words[w].charAt(0).toUpperCase() + words[w].slice(1).toLowerCase();
        }
      }
    }
    return null;
  }

  function killsOf(creature, monsters) {
    if (!creature) return null;
    var i;
    for (i = 0; i < monsters.length; i++) {
      if (monsters[i].name.toLowerCase() === creature.toLowerCase()) return monsters[i].kills;
    }
    for (i = 0; i < monsters.length; i++) {
      if (closeEnough(creature, monsters[i].name)) return monsters[i].kills;
    }
    return null;
  }

  function rewardOf(lines) {
    var best = null;
    lines.forEach(function (line) {
      var low = line.text.toLowerCase();
      var keys = ["analyser", "analyzer", "gain", "/h", "damage", "heal", "loot", "session", "kill"];
      for (var i = 0; i < keys.length; i++) {
        if (low.indexOf(keys[i]) !== -1) return;
      }
      var re = /(\d[\d.,]*)\s*XP\b/ig;
      var match;
      while ((match = re.exec(line.text))) {
        var value = parseNumber(match[1]);
        if (value != null && value >= 10000 && (best == null || value > best)) best = value;
      }
    });
    return best;
  }

  function xpFields(lines) {
    var rawGain = null;
    var xpGain = null;
    var rawRate = null;
    var xpRate = null;
    var rawRateIndex = null;
    lines.forEach(function (line, index) {
      var low = line.text.toLowerCase();
      var compact = low.replace(/ /g, "");
      var nums = numbersIn(line.text);
      if (low.indexOf("xp") === -1 || !nums.length) {
        if (rawRateIndex == null && low.indexOf("xp") !== -1 && compact.indexOf("/h") !== -1 && low.indexOf("raw") !== -1) {
          rawRateIndex = index;
        }
        return;
      }
      var value = nums[nums.length - 1];
      var isRaw = low.indexOf("raw") !== -1;
      var isRate = compact.indexOf("/h") !== -1;
      var isGain = low.indexOf("gain") !== -1;
      if (isRaw && isRate) {
        rawRate = value;
        rawRateIndex = index;
      } else if (isRaw && isGain) rawGain = value;
      else if (isRate && !isRaw) xpRate = value;
      else if (isGain && !isRaw) xpGain = value;
    });
    if (xpRate == null && rawRateIndex != null) {
      var follow = lines.slice(rawRateIndex + 1, rawRateIndex + 4);
      for (var i = 0; i < follow.length; i++) {
        var low = follow[i].text.toLowerCase();
        if (low.indexOf("loot") !== -1 || low.indexOf("supplies") !== -1 || low.indexOf("balance") !== -1) break;
        var nums = numbersIn(follow[i].text);
        if (nums.length && low.indexOf("damage") === -1 && low.indexOf("heal") === -1) {
          xpRate = nums[nums.length - 1];
          break;
        }
      }
    }
    return { rawGain: rawGain, xpGain: xpGain, rawRate: rawRate, xpRate: xpRate };
  }

  function parseTokens(tokens) {
    var lines = groupLines(tokens);
    var killIndex = null;
    var killsDone = null;
    var killsRequired = null;
    var i;
    for (i = 0; i < lines.length; i++) {
      var match = /(\d[\d.,]*)\s*\/\s*(\d[\d.,]*)\s*k[a-z]{2,6}/i.exec(lines[i].text);
      if (match) {
        killIndex = i;
        killsDone = parseNumber(match[1]);
        killsRequired = parseNumber(match[2]);
        break;
      }
    }
    var reward = rewardOf(lines);
    var creature = killIndex != null ? taskCreature(lines, killIndex) : null;
    var monsters = monstersOf(lines);
    var minutes = minutesOf(lines);
    var xp = xpFields(lines);
    var estimated = false;
    var warnings = [];
    var xpRate = xp.xpRate;
    if (xpRate == null && xp.rawRate && xp.xpGain && xp.rawGain) {
      var ratio = xp.xpGain / xp.rawGain;
      if (ratio >= 1.05 && ratio <= 2.6) {
        xpRate = Math.round(xp.rawRate * ratio);
        estimated = true;
        warnings.push("XP/h was worked out from the raw and boosted totals. The analyser figure itself did not read cleanly.");
      }
    }
    var isTask = killIndex != null;
    var isHunt = monsters.length > 0 || (minutes != null && (xpRate != null || xp.rawRate != null));
    var kind;
    if (isTask && isHunt) kind = "both";
    else if (isTask) kind = "task";
    else if (isHunt) kind = "hunt";
    else {
      kind = "unknown";
      warnings.push("This photo did not look like a task or a hunt analyser.");
    }
    if ((kind === "hunt" || kind === "both") && !creature && monsters.length) creature = monsters[0].name;
    var kills = killsOf(creature, monsters);
    if (kills == null && kind === "hunt" && monsters.length) {
      kills = monsters[0].kills;
      creature = monsters[0].name;
    }
    var completed = killsDone != null && killsRequired != null && killsDone >= killsRequired;
    if (kind === "task" && !creature) warnings.push("Couldn't read the creature name.");
    if ((kind === "hunt" || kind === "both") && minutes == null) warnings.push("Couldn't read the session time.");
    return {
      kind: kind,
      creature: creature,
      difficulty: difficultyOf(lines),
      kills: kills,
      killsRequired: killsRequired,
      killsDone: killsDone,
      minutes: minutes,
      rewardXp: reward,
      xpPerHour: xpRate,
      xpPerHourEstimated: estimated,
      rawXpPerHour: xp.rawRate,
      xpGain: xp.xpGain,
      rawXpGain: xp.rawGain,
      completed: completed,
      monsters: monsters,
      warnings: warnings,
      _lines: lines.map(function (line) { return line.text; })
    };
  }

  function combine(parses) {
    var hunts = [];
    var tasks = [];
    var cards = [];
    (parses || []).forEach(function (item) {
      var kind = item.kind;
      if (kind === "both") cards.push(Object.assign({}, item));
      else if (kind === "task") tasks.push(item);
      else if (kind === "hunt") hunts.push(item);
      else cards.push(Object.assign({}, item));
    });
    var used = {};
    tasks.forEach(function (task) {
      var match = null;
      hunts.forEach(function (hunt, index) {
        if (match || used[index]) return;
        var names = (hunt.monsters || []).map(function (monster) { return monster.name; });
        if (task.creature && names.some(function (name) { return closeEnough(task.creature, name); })) {
          match = { index: index, hunt: hunt };
        }
      });
      var card = Object.assign({}, task);
      card.warnings = (task.warnings || []).slice();
      if (match) {
        used[match.index] = true;
        card.kind = "both";
        card.minutes = match.hunt.minutes;
        card.xpPerHour = match.hunt.xpPerHour;
        card.xpPerHourEstimated = !!match.hunt.xpPerHourEstimated;
        card.rawXpPerHour = match.hunt.rawXpPerHour;
        card.xpGain = match.hunt.xpGain;
        card.rawXpGain = match.hunt.rawXpGain;
        card.monsters = match.hunt.monsters || [];
        card.kills = killsOf(card.creature, card.monsters);
        card.warnings = card.warnings.concat(match.hunt.warnings || []);
        card.images = (task.images || []).concat(match.hunt.images || []);
      }
      cards.push(card);
    });
    hunts.forEach(function (hunt, index) {
      if (!used[index]) cards.push(Object.assign({}, hunt));
    });
    cards.forEach(function (card) { delete card._lines; });
    return cards;
  }

  function project(runs, taskKills, killsDone, rewardXp) {
    var pace = (runs || []).filter(function (run) { return (run.minutes || 0) > 0 && (run.kills || 0) > 0; });
    if (taskKills == null) {
      for (var i = 0; i < (runs || []).length; i++) {
        if (runs[i].killsRequired) { taskKills = runs[i].killsRequired; break; }
      }
    }
    if (rewardXp == null) {
      for (var j = 0; j < (runs || []).length; j++) {
        if (runs[j].rewardXp) { rewardXp = runs[j].rewardXp; break; }
      }
    }
    var result = {
      known: !!(runs && runs.length),
      samples: pace.length,
      perHour: null,
      huntMinutes: null,
      huntKills: null,
      xpPerHour: null,
      estMinutes: null,
      remainingMinutes: null,
      rewardXpPerHour: null,
      taskKills: taskKills == null ? null : taskKills,
      killsDone: null,
      rewardXp: rewardXp == null ? null : rewardXp,
      spread: null
    };
    if (!pace.length) return result;
    var huntKills = 0;
    var huntMinutes = 0;
    pace.forEach(function (run) {
      huntKills += run.kills;
      huntMinutes += run.minutes;
    });
    result.huntKills = huntKills;
    result.huntMinutes = huntMinutes;
    result.perHour = huntKills / huntMinutes * 60;
    var rated = pace.filter(function (run) { return run.xpPerHour; });
    if (rated.length) {
      var weight = 0;
      var weighted = 0;
      rated.forEach(function (run) {
        weight += run.minutes;
        weighted += run.xpPerHour * run.minutes;
      });
      result.xpPerHour = weighted / weight;
    }
    if (taskKills && huntKills) {
      result.estMinutes = taskKills * huntMinutes / huntKills;
      if (rewardXp && result.estMinutes) result.rewardXpPerHour = rewardXp / result.estMinutes * 60;
      if (pace.length >= 2) {
        var projections = pace.map(function (run) { return taskKills * run.minutes / run.kills; });
        var low = Math.min.apply(null, projections);
        var high = Math.max.apply(null, projections);
        if (high - low >= 2) result.spread = [low, high];
      }
    }
    return result;
  }

  function resolveName(creature, names) {
    creature = normalizeName(creature || "");
    if (!creature) return { name: null, renamedFrom: null };
    var i;
    for (i = 0; i < names.length; i++) {
      if (names[i].toLowerCase() === creature.toLowerCase()) return { name: names[i], renamedFrom: null };
    }
    var best = null;
    var bestDist = 99;
    for (i = 0; i < names.length; i++) {
      if (!closeEnough(creature, names[i])) continue;
      var dist = levenshtein(creature, names[i]);
      if (dist < bestDist) {
        best = names[i];
        bestDist = dist;
      }
    }
    if (best) return { name: best, renamedFrom: creature };
    return { name: creature, renamedFrom: null };
  }

  function duplicateOf(runs, card) {
    if (card.minutes && card.kills) {
      for (var i = 0; i < runs.length; i++) {
        if (runs[i].kills === card.kills && runs[i].minutes != null && Math.abs(runs[i].minutes - card.minutes) < 0.51) {
          return runs[i];
        }
      }
    }
    return null;
  }

  function decorate(card, ctx) {
    ctx = ctx || {};
    var names = ctx.names || [];
    var original = card.creature;
    var resolved = resolveName(original, names);
    if (resolved.renamedFrom && resolved.name) {
      card.renamedFrom = original;
      card.creature = resolved.name;
      var matched = null;
      (card.monsters || []).some(function (monster) {
        if (monster.name.toLowerCase() === resolved.name.toLowerCase() || closeEnough(resolved.name, monster.name)) {
          matched = monster.kills;
          return true;
        }
        return false;
      });
      if (matched) card.kills = matched;
    } else if (resolved.name) {
      card.creature = resolved.name;
    }
    var runs = ctx.runsFor ? ctx.runsFor(card.creature) : [];
    card.estimate = project(runs, card.killsRequired, null, card.rewardXp);
    card.alreadyLogged = duplicateOf(runs, card) != null;
    if (!card.alreadyLogged && !card.minutes && card.killsRequired) {
      for (var i = 0; i < runs.length; i++) {
        if (runs[i].killsRequired === card.killsRequired && runs[i].rewardXp === card.rewardXp) {
          card.alreadyLogged = true;
          break;
        }
      }
    }
    delete card._lines;
    return card;
  }

  function getService() {
    if (!servicePromise) {
      servicePromise = import("https://esm.sh/ppu-paddle-ocr@6.4.3/web").then(function (mod) {
        var service = new mod.PaddleOcrService({
          recognition: { minimumConfidence: 0.45 }
        });
        return service.initialize().then(function () { return service; });
      }).catch(function (err) {
        servicePromise = null;
        throw err;
      });
    }
    return servicePromise;
  }

  function loadHeic() {
    if (!heicPromise) {
      heicPromise = import("https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/heic-to.js").then(function (mod) {
        return mod.heicTo;
      }).catch(function (err) {
        heicPromise = null;
        throw err;
      });
    }
    return heicPromise;
  }

  function decodeBitmap(blob) {
    return createImageBitmap(blob, { imageOrientation: "from-image" }).catch(function () {
      return createImageBitmap(blob);
    });
  }

  function openBitmap(file) {
    return decodeBitmap(file).catch(function () {
      return loadHeic().then(function (heicTo) {
        return heicTo({ blob: file, type: "bitmap" });
      });
    }).catch(function () {
      var err = new Error("photo");
      err.name = "PhotoType";
      throw err;
    });
  }

  function bitmapToCanvas(bitmap, targetLong) {
    var longEdge = Math.max(bitmap.width, bitmap.height) || 1;
    var scale = targetLong / longEdge;
    var canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function tokensFromResult(result, width, height) {
    return ((result && result.results) || []).map(function (row) {
      var box = row.box || {};
      return {
        text: String(row.text || "").trim(),
        conf: row.confidence == null ? 1 : row.confidence,
        x: (box.x || 0) / width,
        y: (box.y || 0) / height
      };
    }).filter(function (token) { return token.text; });
  }

  function readFiles(files, ctx, hooks) {
    var list = Array.prototype.slice.call(files || []);
    var parses = [];
    var chain = Promise.resolve();
    list.forEach(function (file, index) {
      chain = chain.then(function () {
        if (hooks && hooks.onFile) hooks.onFile(index, list.length);
        return openBitmap(file).then(function (bitmap) {
          var nativeLong = Math.min(3600, Math.max(bitmap.width, bitmap.height));
          var canvas = bitmapToCanvas(bitmap, nativeLong);
          return getService().then(function (service) {
            return service.recognize(canvas, { flatten: true }).then(function (result) {
              var tokens = tokensFromResult(result, canvas.width, canvas.height);
              var parsed = parseTokens(tokens);
              var detailLong = Math.min(3600, Math.max(nativeLong, 3200));
              if ((parsed.kind === "task" && parsed.creature) || detailLong === nativeLong) {
                if (bitmap.close) bitmap.close();
                parsed.images = [URL.createObjectURL(file)];
                parses.push(parsed);
                return;
              }
              var detail = bitmapToCanvas(bitmap, detailLong);
              if (bitmap.close) bitmap.close();
              return service.recognize(detail, { flatten: true }).then(function (again) {
                var merged = parseTokens(tokens.concat(tokensFromResult(again, detail.width, detail.height)));
                merged.images = [URL.createObjectURL(file)];
                parses.push(merged);
              }).catch(function () {
                parsed.images = [URL.createObjectURL(file)];
                parses.push(parsed);
              });
            });
          });
        });
      });
    });
    return chain.then(function () {
      return combine(parses).map(function (card) { return decorate(card, ctx); });
    });
  }

  return {
    parseTokens: parseTokens,
    combine: combine,
    project: project,
    decorate: decorate,
    readFiles: readFiles
  };
})();
