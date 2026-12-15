var creatures = [];
var selected = null;
var pending = [];
var adding = false;
var live = true;

var drop = document.getElementById("drop");
var fileInput = document.getElementById("file");
var dropTitle = document.getElementById("drop-title");
var statusEl = document.getElementById("status");
var answersEl = document.getElementById("answers");
var rowsEl = document.getElementById("rows");
var detailEl = document.getElementById("detail");
var pickEl = document.getElementById("pick");
var community = {};

function h(tag, attrs, kids) {
  var node = document.createElement(tag);
  attrs = attrs || {};
  Object.keys(attrs).forEach(function (key) {
    var value = attrs[key];
    if (value == null || value === false) return;
    if (key === "class") node.className = value;
    else if (key.slice(0, 2) === "on" && typeof value === "function") node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  });
  (kids || []).forEach(function (kid) {
    if (kid == null || kid === false) return;
    node.append(kid);
  });
  return node;
}

function api(url, options) {
  return fetch(url, options).then(function (res) {
    return res.json().then(function (body) {
      if (!res.ok) throw new Error(body.error || "Something went wrong.");
      return body;
    });
  });
}

function formatMinutes(value) {
  if (value == null || !isFinite(Number(value))) return "—";
  var rounded = Number(value) < 10 ? Math.round(Number(value) * 10) / 10 : Math.round(Number(value));
  var text = String(rounded).replace(/\.0$/, "");
  if (rounded < 60) return text + " min";
  var hours = Math.floor(rounded / 60);
  var mins = rounded % 60;
  return mins ? hours + " h " + mins + " min" : hours + " h";
}

function trimNum(text) {
  return String(text).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

function formatXp(value) {
  if (value == null || !isFinite(Number(value))) return "—";
  var v = Number(value);
  var abs = Math.abs(v);
  if (abs >= 1e6) {
    var kk = v / 1e6;
    return trimNum(kk.toFixed(kk >= 100 ? 0 : 2)) + "kk";
  }
  if (abs >= 1000) return trimNum((v / 1000).toFixed(abs >= 10000 ? 0 : 1)) + "k";
  return Math.round(v).toLocaleString();
}

function formatWhen(iso) {
  if (!iso) return "";
  var date = new Date(iso);
  if (isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function readXp(value) {
  var text = String(value || "").trim().toLowerCase().replace(/,/g, "").replace(/\s+/g, "");
  if (!text) return null;
  var mult = 1;
  if (text.slice(-2) === "kk") {
    mult = 1e6;
    text = text.slice(0, -2);
  } else if (text.slice(-1) === "k") {
    mult = 1e3;
    text = text.slice(0, -1);
  }
  var n = Number(text);
  if (!isFinite(n) || n < 0) return null;
  return Math.round(n * mult);
}

function readNum(value) {
  var text = String(value || "").trim().replace(/,/g, "");
  if (!text) return null;
  var n = Number(text);
  if (!isFinite(n) || n < 0) return null;
  return n;
}

function setStatus(text, ok) {
  statusEl.textContent = text || "";
  statusEl.className = ok ? "status ok" : "status";
}

function md5(s) {
  function add(x, y) {
    var lsw = (x & 0xffff) + (y & 0xffff);
    var msw = (x >> 16) + (y >> 16) + (lsw >> 16);
    return (msw << 16) | (lsw & 0xffff);
  }
  function cmn(q, a, b, x, s, t) {
    a = add(add(a, q), add(x, t));
    return add((a << s) | (a >>> (32 - s)), b);
  }
  function ff(a, b, c, d, x, s, t) { return cmn((b & c) | ((~b) & d), a, b, x, s, t); }
  function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & (~d)), a, b, x, s, t); }
  function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
  function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | (~d)), a, b, x, s, t); }
  function cycle(x, k) {
    var a = x[0], b = x[1], c = x[2], d = x[3];
    a = ff(a, b, c, d, k[0], 7, -680876936);
    d = ff(d, a, b, c, k[1], 12, -389564586);
    c = ff(c, d, a, b, k[2], 17, 606105819);
    b = ff(b, c, d, a, k[3], 22, -1044525330);
    a = ff(a, b, c, d, k[4], 7, -176418897);
    d = ff(d, a, b, c, k[5], 12, 1200080426);
    c = ff(c, d, a, b, k[6], 17, -1473231341);
    b = ff(b, c, d, a, k[7], 22, -45705983);
    a = ff(a, b, c, d, k[8], 7, 1770035416);
    d = ff(d, a, b, c, k[9], 12, -1958414417);
    c = ff(c, d, a, b, k[10], 17, -42063);
    b = ff(b, c, d, a, k[11], 22, -1990404162);
    a = ff(a, b, c, d, k[12], 7, 1804603682);
    d = ff(d, a, b, c, k[13], 12, -40341101);
    c = ff(c, d, a, b, k[14], 17, -1502002290);
    b = ff(b, c, d, a, k[15], 22, 1236535329);
    a = gg(a, b, c, d, k[1], 5, -165796510);
    d = gg(d, a, b, c, k[6], 9, -1069501632);
    c = gg(c, d, a, b, k[11], 14, 643717713);
    b = gg(b, c, d, a, k[0], 20, -373897302);
    a = gg(a, b, c, d, k[5], 5, -701558691);
    d = gg(d, a, b, c, k[10], 9, 38016083);
    c = gg(c, d, a, b, k[15], 14, -660478335);
    b = gg(b, c, d, a, k[4], 20, -405537848);
    a = gg(a, b, c, d, k[9], 5, 568446438);
    d = gg(d, a, b, c, k[14], 9, -1019803690);
    c = gg(c, d, a, b, k[3], 14, -187363961);
    b = gg(b, c, d, a, k[8], 20, 1163531501);
    a = gg(a, b, c, d, k[13], 5, -1444681467);
    d = gg(d, a, b, c, k[2], 9, -51403784);
    c = gg(c, d, a, b, k[7], 14, 1735328473);
    b = gg(b, c, d, a, k[12], 20, -1926607734);
    a = hh(a, b, c, d, k[5], 4, -378558);
    d = hh(d, a, b, c, k[8], 11, -2022574463);
    c = hh(c, d, a, b, k[11], 16, 1839030562);
    b = hh(b, c, d, a, k[14], 23, -35309556);
    a = hh(a, b, c, d, k[1], 4, -1530992060);
    d = hh(d, a, b, c, k[4], 11, 1272893353);
    c = hh(c, d, a, b, k[7], 16, -155497632);
    b = hh(b, c, d, a, k[10], 23, -1094730640);
    a = hh(a, b, c, d, k[13], 4, 681279174);
    d = hh(d, a, b, c, k[0], 11, -358537222);
    c = hh(c, d, a, b, k[3], 16, -722521979);
    b = hh(b, c, d, a, k[6], 23, 76029189);
    a = hh(a, b, c, d, k[9], 4, -640364487);
    d = hh(d, a, b, c, k[12], 11, -421815835);
    c = hh(c, d, a, b, k[15], 16, 530742520);
    b = hh(b, c, d, a, k[2], 23, -995338651);
    a = ii(a, b, c, d, k[0], 6, -198630844);
    d = ii(d, a, b, c, k[7], 10, 1126891415);
    c = ii(c, d, a, b, k[14], 15, -1416354905);
    b = ii(b, c, d, a, k[5], 21, -57434055);
    a = ii(a, b, c, d, k[12], 6, 1700485571);
    d = ii(d, a, b, c, k[3], 10, -1894986606);
    c = ii(c, d, a, b, k[10], 15, -1051523);
    b = ii(b, c, d, a, k[1], 21, -2054922799);
    a = ii(a, b, c, d, k[8], 6, 1873313359);
    d = ii(d, a, b, c, k[15], 10, -30611744);
    c = ii(c, d, a, b, k[6], 15, -1560198380);
    b = ii(b, c, d, a, k[13], 21, 1309151649);
    a = ii(a, b, c, d, k[4], 6, -145523070);
    d = ii(d, a, b, c, k[11], 10, -1120210379);
    c = ii(c, d, a, b, k[2], 15, 718787259);
    b = ii(b, c, d, a, k[9], 21, -343485551);
    x[0] = add(a, x[0]);
    x[1] = add(b, x[1]);
    x[2] = add(c, x[2]);
    x[3] = add(d, x[3]);
  }
  function block(text) {
    var words = [], i;
    for (i = 0; i < 64; i += 4) {
      words[i >> 2] = text.charCodeAt(i) + (text.charCodeAt(i + 1) << 8) + (text.charCodeAt(i + 2) << 16) + (text.charCodeAt(i + 3) << 24);
    }
    return words;
  }
  function hex(n) {
    var out = "", j;
    for (j = 0; j < 4; j++) out += ("0" + ((n >> (j * 8)) & 255).toString(16)).slice(-2);
    return out;
  }
  var n = s.length;
  var state = [1732584193, -271733879, -1732584194, 271733878];
  var i;
  for (i = 64; i <= n; i += 64) cycle(state, block(s.substring(i - 64, i)));
  s = s.substring(i - 64);
  var tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (i = 0; i < s.length; i++) tail[i >> 2] |= s.charCodeAt(i) << ((i % 4) << 3);
  tail[i >> 2] |= 0x80 << ((i % 4) << 3);
  if (i > 55) {
    cycle(state, tail);
    tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  tail[14] = n * 8;
  cycle(state, tail);
  return hex(state[0]) + hex(state[1]) + hex(state[2]) + hex(state[3]);
}

function creatureSprite(name) {
  var file = String(name || "").trim().replace(/\s+/g, "_");
  if (!file || file === "Unknown_creature") return "";
  if (!/\.gif$/i.test(file)) file += ".gif";
  var hash = md5(file);
  return "https://www.tibiawiki.com.br/images/" + hash.charAt(0) + "/" + hash.slice(0, 2) + "/" + encodeURIComponent(file);
}

function sprite(name, large) {
  var src = creatureSprite(name);
  if (!src) return null;
  return h("img", {
    class: large ? "sprite sprite-lg" : "sprite",
    src: src,
    alt: "",
    width: "64",
    height: "64",
    onerror: function (event) { event.currentTarget.remove(); }
  });
}

function paceLine(summary) {
  if (!summary || !summary.samples) return "";
  var rate = Math.round(summary.perHour).toLocaleString();
  var body = summary.huntKills.toLocaleString() + " kills in " + formatMinutes(summary.huntMinutes) + " · " + rate + " an hour";
  if (summary.samples === 1) return body + ".";
  return summary.samples + " hunts, " + body + ".";
}

function applyCreatures(body) {
  creatures = body.creatures || [];
  if (selected) {
    var still = creatures.filter(function (item) { return item.creature === selected; })[0];
    if (!still && creatures[0]) selected = creatures[0].creature;
  } else if (creatures[0]) {
    selected = creatures[0].creature;
  }
  renderTable();
  renderDetail();
  renderPick();
}

function showSavedLog() {
  live = false;
  drop.classList.add("locked");
  fileInput.disabled = true;
  dropTitle.textContent = "Saved hunts";
  var sub = drop.querySelector(".drop-sub");
  if (sub) sub.textContent = "This public page shows the saved log. New photos are read in the copy that runs on your computer.";
  var add = document.getElementById("add");
  if (add) add.hidden = true;
}

function loadCreatures() {
  return api("/api/creatures").then(applyCreatures).catch(function () {
    return fetch("creatures.json").then(function (res) {
      if (!res.ok) throw new Error("Couldn't load the log.");
      return res.json();
    }).then(function (body) {
      showSavedLog();
      applyCreatures(body);
    });
  });
}

function renderTable() {
  rowsEl.textContent = "";
  if (!creatures.length) {
    var row = h("tr", null, [h("td", { colspan: "7", class: "empty" }, ["No hunts yet. Drop a photo or add one by hand."])]);
    rowsEl.append(row);
    return;
  }
  creatures.forEach(function (item) {
    var summary = item.summary || {};
    var timeCell = summary.estMinutes ? formatMinutes(summary.estMinutes) : "—";
    var rateCell = summary.perHour ? Math.round(summary.perHour).toLocaleString() : "—";
    var choose = function () { chooseCreature(item.creature); };
    var tr = h("tr", {
      class: item.creature === selected ? "selected" : "",
      onclick: choose
    }, [
      h("td", null, [h("span", { class: "mob" }, [
        sprite(item.creature),
        h("button", { class: "name", type: "button", onclick: function (event) { event.stopPropagation(); choose(); } }, [item.creature])
      ])]),
      h("td", null, [summary.taskKills ? summary.taskKills.toLocaleString() + " kills" : "—", item.difficulty ? h("div", { class: "hint" }, [item.difficulty]) : null]),
      h("td", null, [timeCell]),
      h("td", null, [rateCell]),
      h("td", null, [formatXp(summary.xpPerHour)]),
      h("td", null, [formatXp(summary.rewardXpPerHour)]),
      h("td", null, [String(summary.samples || 0)])
    ]);
    rowsEl.append(tr);
  });
}

function currentCreature() {
  return creatures.filter(function (item) { return item.creature === selected; })[0] || null;
}

function field(label, value, attrs) {
  var input = h("input", Object.assign({ value: value == null ? "" : String(value) }, attrs || {}));
  return h("label", { class: "field" + (attrs && attrs.wide ? " wide" : "") }, [label, input]);
}

function renderDetail() {
  detailEl.textContent = "";
  if (adding) {
    detailEl.append(editorPanel(null));
    return;
  }
  var item = currentCreature();
  if (!item) {
    detailEl.append(h("p", { class: "empty" }, ["Your log will show each creature's time and XP per hour here."]));
    return;
  }
  var summary = item.summary || {};
  var headTime = summary.estMinutes ? formatMinutes(summary.estMinutes) : summary.perHour ? Math.round(summary.perHour).toLocaleString() + "/h" : "No pace yet";
  var note;
  if (summary.estMinutes) {
    note = "For " + summary.taskKills.toLocaleString() + " kills, from " + Math.round(summary.perHour).toLocaleString() + " an hour.";
  } else if (summary.perHour) {
    note = Math.round(summary.perHour).toLocaleString() + " kills an hour. No task size saved for this creature yet.";
  } else {
    note = "No hunt analyser for this creature yet.";
  }
  var stats = h("div", { class: "stats" }, [
    stat(formatXp(summary.xpPerHour), "XP/h while hunting"),
    stat(formatXp(summary.rewardXpPerHour), "Task reward per hour"),
    stat(summary.perHour ? Math.round(summary.perHour).toLocaleString() : "—", "Kills an hour")
  ]);
  var list = h("ul", { class: "runs" });
  item.runs.forEach(function (run) {
    list.append(runRow(run, item.creature));
  });
  detailEl.append(h("div", { class: "panel" }, [
    h("div", { class: "mob" }, [
      sprite(item.creature, true),
      h("div", null, [
        h("p", { class: "kicker" }, [item.difficulty || (summary.taskKills ? "Task" : "From the analyser")]),
        h("h2", null, [item.creature])
      ])
    ]),
    h("p", { class: summary.estMinutes || summary.perHour ? "time" : "time quiet" }, [headTime]),
    h("p", { class: "time-note" }, [note]),
    h("p", { class: "why" }, [paceLine(summary)]),
    communityLine(item.creature, summary.perHour),
    summary.spread ? h("p", { class: "why" }, ["Your hunts for this size run from " + formatMinutes(summary.spread[0]) + " to " + formatMinutes(summary.spread[1]) + "."]) : null,
    stats,
    list
  ]));
}

function communityLine(name, yourRate) {
  var entry = community[name];
  if (!entry || !(entry.spots || []).length) return null;
  var spot = entry.spots[0];
  var text = "Community solo hunts average " + Math.round(spot.killsPerHour).toLocaleString() + " an hour at " + spot.name + " (" + spot.hunts + " hunts, about " + formatXp(spot.profitPerHour) + " profit an hour).";
  if (yourRate) text += " Your analyser is " + Math.round(yourRate).toLocaleString() + " an hour.";
  var alt = entry.spots[1];
  if (alt && alt.profitPerHour >= spot.profitPerHour * 1.5 && alt.killsPerHour < spot.killsPerHour * 0.75) {
    text += " " + alt.name + " is slower at " + Math.round(alt.killsPerHour).toLocaleString() + " an hour, with about " + formatXp(alt.profitPerHour) + " profit.";
  }
  if (entry.difficulties && entry.difficulties.length) {
    text += " The task board rolls this creature as " + entry.difficulties.join(" or ") + ".";
  }
  return h("p", { class: "why community" }, [text]);
}

function chooseCreature(name) {
  selected = name;
  adding = false;
  renderTable();
  renderDetail();
  renderPick();
}

function renderPick() {
  if (!pickEl) return;
  var tasks = creatures.filter(function (item) {
    return item.summary && item.summary.taskKills && item.summary.estMinutes;
  });
  pickEl.textContent = "";
  if (tasks.length < 2) {
    pickEl.hidden = true;
    return;
  }
  var fastest = tasks.slice().sort(function (a, b) { return a.summary.estMinutes - b.summary.estMinutes; })[0];
  var bounty = tasks.filter(function (item) { return item.summary.rewardXpPerHour; })
    .sort(function (a, b) { return b.summary.rewardXpPerHour - a.summary.rewardXpPerHour; })[0];
  var hunt = tasks.filter(function (item) { return item.summary.xpPerHour; })
    .sort(function (a, b) { return b.summary.xpPerHour - a.summary.xpPerHour; })[0];
  pickEl.hidden = false;
  pickEl.append(
    pickCard("Fastest finish", fastest, formatMinutes(fastest.summary.estMinutes)),
    bounty ? pickCard("Best bounty per hour", bounty, formatXp(bounty.summary.rewardXpPerHour) + "/h") : null,
    hunt ? pickCard("Best hunt XP per hour", hunt, formatXp(hunt.summary.xpPerHour) + "/h") : null
  );
}

function pickCard(label, item, value) {
  return h("button", {
    type: "button",
    class: "pick-card" + (item.creature === selected ? " on" : ""),
    onclick: function () { chooseCreature(item.creature); }
  }, [
    h("span", null, [label]),
    h("span", { class: "mob" }, [sprite(item.creature), h("b", null, [item.creature])]),
    h("em", null, [value])
  ]);
}

function stat(value, label) {
  return h("div", { class: "stat" }, [h("b", null, [value]), h("span", null, [label])]);
}

function runRow(run, pageName) {
  var owns = run.owns !== false && (!pageName || run.creature === pageName);
  var kills = run.paceKills || run.kills;
  var bits = [formatWhen(run.createdAt)];
  if (!owns && run.creature) bits.push("during " + run.creature);
  if (run.minutes && kills) {
    bits.push(kills.toLocaleString() + " kills in " + formatMinutes(run.minutes));
    bits.push(Math.round(kills / run.minutes * 60).toLocaleString() + "/h");
  }
  if (owns && run.killsRequired) bits.push("task " + Number(run.killsRequired).toLocaleString());
  if (owns && run.xpPerHour) bits.push(formatXp(run.xpPerHour) + " XP/h");
  if (owns && run.rewardXp) bits.push(formatXp(run.rewardXp) + " reward");
  var shots = h("div", { class: "shots" });
  (run.images || []).forEach(function (src) {
    shots.append(h("a", { href: src, target: "_blank" }, [h("img", { src: src, alt: "" })]));
  });
  return h("li", null, [
    h("div", { class: "run-main" }, [
      h("div", null, [bits.filter(Boolean).join(" · ")]),
      run.note ? h("div", { class: "hint" }, [run.note]) : null,
      shots.childNodes.length ? shots : null
    ]),
    h("div", { class: "run-actions" }, [
      owns && live ? h("button", { class: "ghost", type: "button", onclick: function () { openEditor(run); } }, ["Edit"]) : null,
      owns && live ? h("button", { class: "textish", type: "button", onclick: function (event) { removeRun(run, event.currentTarget); } }, ["Delete"]) : null
    ])
  ]);
}

function openEditor(run) {
  adding = false;
  detailEl.textContent = "";
  detailEl.append(editorPanel(run));
}

function editorPanel(run) {
  var form = document.createElement("form");
  form.className = "panel";
  var title = run ? "Edit " + run.creature : "Add a hunt";
  form.append(
    h("div", { class: "detail-head" }, [
      h("div", { class: "mob" }, [run ? sprite(run.creature, true) : null, h("h2", null, [title])]),
      h("button", { class: "textish", type: "button", onclick: function () { adding = false; renderDetail(); } }, ["Cancel"])
    ]),
    field("Creature", run ? run.creature : "", { name: "creature", required: "true" }),
    field("Difficulty", run ? run.difficulty || "" : "Master", { name: "difficulty" }),
    field("Minutes", run && run.minutes != null ? run.minutes : "", { name: "minutes", inputmode: "decimal" }),
    field("Kills in the hunt", run && run.kills != null ? run.kills : "", { name: "kills", inputmode: "numeric" }),
    field("Task size", run && run.killsRequired != null ? run.killsRequired : "", { name: "killsRequired", inputmode: "numeric" }),
    field("XP per hour", run && run.xpPerHour != null ? Number(run.xpPerHour).toLocaleString("en-US") : "", { name: "xpPerHour" }),
    field("Task reward XP", run && run.rewardXp != null ? Number(run.rewardXp).toLocaleString("en-US") : "", { name: "rewardXp" }),
    field("Note", run ? run.note || "" : "", { name: "note", wide: true })
  );
  var save = h("button", { class: "solid", type: "submit" }, [run ? "Save changes" : "Save hunt"]);
  form.append(h("div", { class: "actions" }, [save]));
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = formData(form);
    if (run) data.images = run.images || [];
    if (run) data.monsters = run.monsters || [];
    var url = run ? "/api/runs/" + run.id : "/api/runs";
    var method = run ? "PUT" : "POST";
    save.disabled = true;
    api(url, { method: method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (body) {
        adding = false;
        selected = body.creature || data.creature;
        setStatus(run ? "Updated." : "Saved " + selected + ".", true);
        return loadCreatures();
      })
      .catch(function (err) {
        save.disabled = false;
        setStatus(err.message);
      });
  });
  return form;
}

function formData(form) {
  var get = function (name) { return form.elements[name] ? form.elements[name].value : ""; };
  return {
    creature: get("creature").trim(),
    difficulty: get("difficulty").trim(),
    minutes: readNum(get("minutes")),
    kills: readNum(get("kills")),
    killsRequired: readNum(get("killsRequired")),
    xpPerHour: readXp(get("xpPerHour")),
    rewardXp: readXp(get("rewardXp")),
    note: get("note").trim()
  };
}

function removeRun(run, button) {
  if (button.getAttribute("data-armed") !== "1") {
    button.setAttribute("data-armed", "1");
    button.textContent = "Confirm";
    window.setTimeout(function () {
      if (button.getAttribute("data-armed") === "1") {
        button.removeAttribute("data-armed");
        button.textContent = "Delete";
      }
    }, 4000);
    return;
  }
  api("/api/runs/" + run.id, { method: "DELETE" }).then(function () {
    setStatus("Removed.", true);
    return loadCreatures();
  }).catch(function (err) { setStatus(err.message); });
}

function renderAnswers() {
  answersEl.textContent = "";
  pending.forEach(function (card, index) {
    answersEl.append(answerCard(card, index));
  });
}

function answerCard(card, index) {
  var photos = h("div", { class: "photos" });
  (card.images || []).forEach(function (src) {
    photos.append(h("a", { href: src, target: "_blank" }, [h("img", { src: src, alt: "Uploaded screenshot" })]));
  });
  if (!photos.childNodes.length) photos.append(h("p", { class: "hint" }, ["No preview"]));
  var verdict = h("div", { class: "verdict" });
  fillVerdict(verdict, card);
  var fields = h("div", { class: "fields" });
  fields.append(
    labeled("Creature", input("creature", card.creature || "")),
    labeled("Difficulty", input("difficulty", card.difficulty || "")),
    labeled("Task size", input("killsRequired", card.killsRequired != null ? card.killsRequired : "")),
    labeled("Minutes", input("minutes", card.minutes != null ? card.minutes : "")),
    labeled("Kills in the hunt", input("kills", card.kills != null ? card.kills : "")),
    labeled("XP per hour", input("xpPerHour", card.xpPerHour != null ? Number(card.xpPerHour).toLocaleString("en-US") : "")),
    labeled("Task reward XP", input("rewardXp", card.rewardXp != null ? Number(card.rewardXp).toLocaleString("en-US") : ""))
  );
  var chips = h("div", { class: "chips" });
  (card.monsters || []).forEach(function (monster) {
    var on = monster.name === (card.creature || "");
    chips.append(h("button", {
      type: "button",
      class: on ? "chip on" : "chip",
      onclick: function () { pickMonster(card, monster, article); }
    }, [sprite(monster.name), monster.kills + " " + monster.name]));
  });
  var save = h("button", { class: "solid", type: "button" }, [card.alreadyLogged ? "Already in your log" : "Save to my log"]);
  save.disabled = !!card.alreadyLogged;
  var note = h("p", { class: "save-note" });
  save.addEventListener("click", function () {
    readCard(card, article);
    save.disabled = true;
    api("/api/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cardPayload(card))
    }).then(function (body) {
      if (body.duplicate) setStatus(card.creature + " was already in the log. The time above is from that hunt.", true);
      else setStatus("Saved " + (body.creature || card.creature) + ".", true);
      selected = body.creature || card.creature;
      pending.splice(index, 1);
      renderAnswers();
      return loadCreatures();
    }).catch(function (err) {
      save.disabled = false;
      setStatus(err.message);
    });
  });
  var dismiss = h("button", {
    class: "ghost",
    type: "button",
    onclick: function () {
      pending.splice(index, 1);
      renderAnswers();
    }
  }, ["Dismiss"]);
  fields.addEventListener("input", function () {
    readCard(card, article);
    card.dirty = true;
    save.disabled = false;
    save.textContent = "Save to my log";
    scheduleEstimate(card, verdict);
  });
  var article = h("article", { class: "answer" }, [
    photos,
    h("div", null, [
      verdict,
      (card.monsters || []).length > 1 ? chips : null,
      fields,
      (card.warnings || []).length ? h("p", { class: "warn" }, [card.warnings.join(" ")]) : null,
      h("div", { class: "actions" }, [save, dismiss]),
      note
    ])
  ]);
  return article;
}

function input(name, value) {
  return h("input", { name: name, value: value == null ? "" : String(value) });
}

function labeled(text, control) {
  return h("label", { class: "field" }, [text, control]);
}

function readCard(card, article) {
  var get = function (name) {
    var node = article.querySelector('[name="' + name + '"]');
    return node ? node.value : "";
  };
  card.creature = get("creature").trim();
  card.difficulty = get("difficulty").trim();
  card.killsRequired = readNum(get("killsRequired"));
  card.minutes = readNum(get("minutes"));
  card.kills = readNum(get("kills"));
  card.xpPerHour = readXp(get("xpPerHour"));
  card.rewardXp = readXp(get("rewardXp"));
}

function cardPayload(card) {
  return {
    creature: card.creature,
    difficulty: card.difficulty,
    kills: card.kills,
    killsRequired: card.killsRequired,
    minutes: card.minutes,
    xpPerHour: card.xpPerHour,
    rewardXp: card.rewardXp,
    monsters: card.monsters || [],
    images: card.images || [],
    note: ""
  };
}

function pickMonster(card, monster, article) {
  var creatureInput = article.querySelector('[name="creature"]');
  var killsInput = article.querySelector('[name="kills"]');
  creatureInput.value = monster.name;
  killsInput.value = monster.kills;
  var taskName = card.taskCreature;
  if (taskName && monster.name !== taskName) {
    article.querySelector('[name="killsRequired"]').value = "";
    article.querySelector('[name="rewardXp"]').value = "";
  }
  article.querySelectorAll(".chip").forEach(function (chip) {
    chip.className = chip.textContent === monster.kills + " " + monster.name ? "chip on" : "chip";
  });
  readCard(card, article);
  var save = article.querySelector(".solid");
  save.disabled = false;
  save.textContent = "Save to my log";
  var verdict = article.querySelector(".verdict");
  scheduleEstimate(card, verdict);
}

function scheduleEstimate(card, verdict) {
  window.clearTimeout(card._timer);
  card._timer = window.setTimeout(function () {
    var params = new URLSearchParams();
    params.set("creature", card.creature || "");
    params.set("kills", card.killsRequired != null ? String(card.killsRequired) : "");
    params.set("reward", card.rewardXp != null ? String(card.rewardXp) : "");
    api("/api/estimate?" + params.toString()).then(function (body) {
      if (body.renamedFrom && body.creature && body.creature !== card.creature) {
        card.renamedFrom = body.renamedFrom;
      }
      card.estimate = body.estimate;
      if (body.creature) card.matchedName = body.creature;
      fillVerdict(verdict, card);
    }).catch(function () {});
  }, 180);
}

function fillVerdict(verdict, card) {
  verdict.textContent = "";
  var estimate = card.estimate || {};
  var name = card.creature || "Unknown creature";
  var photoMinutes = card.kills && card.minutes && card.killsRequired ? card.killsRequired * card.minutes / card.kills : null;
  var photoRate = card.kills && card.minutes ? card.kills / card.minutes * 60 : null;
  var photoReward = photoMinutes && card.rewardXp ? card.rewardXp / photoMinutes * 60 : null;
  var mobLine = (card.monsters || []).length && card.minutes ? card.monsters.map(function (monster) {
    return monster.name + " " + Math.round(monster.kills / card.minutes * 60).toLocaleString() + "/h";
  }).join(" · ") : "";
  var kicker = "Not in your log yet";
  if (card.renamedFrom) kicker = "Matched to your log";
  else if (estimate.samples) kicker = "Already in your log";
  else if (estimate.known) kicker = "In your log, no pace yet";
  else if (photoMinutes || photoRate) kicker = "From this photo";
  var timeText = "No pace yet";
  var timeClass = "time quiet";
  var note = "Drop the hunt analyser. Its time and creatures killed become the kills per hour.";
  if (estimate.estMinutes) {
    timeText = formatMinutes(estimate.estMinutes);
    timeClass = "time";
    note = "For " + Number(estimate.taskKills).toLocaleString() + " kills, at " + Math.round(estimate.perHour).toLocaleString() + " an hour.";
  } else if (photoMinutes && !estimate.samples) {
    timeText = formatMinutes(photoMinutes);
    timeClass = "time";
    note = "From this photo, before it's saved. " + Number(card.kills).toLocaleString() + " kills in " + formatMinutes(card.minutes) + ".";
  } else if (photoRate && !estimate.samples) {
    timeText = Math.round(photoRate).toLocaleString() + "/h";
    timeClass = "time";
    note = Number(card.kills).toLocaleString() + " kills in " + formatMinutes(card.minutes) + ". Save it, and the next task photo will get a time.";
  }
  var taskBits = [];
  if (card.difficulty) taskBits.push(card.difficulty);
  if (card.killsRequired) taskBits.push(Number(card.killsRequired).toLocaleString() + " kills");
  if (card.rewardXp) taskBits.push(formatXp(card.rewardXp) + " reward");
  verdict.append(
    h("div", { class: "mob" }, [
      sprite(card.creature, true),
      h("div", null, [
        h("p", { class: "kicker" }, [kicker]),
        h("h2", null, [name])
      ])
    ]),
    taskBits.length ? h("p", { class: "taskline" }, [taskBits.join(" · ")]) : null,
    card.renamedFrom ? h("p", { class: "hint" }, ["The photo read as “" + card.renamedFrom + "”."]) : null,
    h("p", { class: timeClass }, [timeText]),
    h("p", { class: "time-note" }, [note]),
    estimate.samples ? h("p", { class: "why" }, [paceLine(estimate)]) : null,
    mobLine ? h("p", { class: "why" }, [mobLine]) : null,
    estimate.spread ? h("p", { class: "why" }, ["Your hunts for this size run from " + formatMinutes(estimate.spread[0]) + " to " + formatMinutes(estimate.spread[1]) + "."]) : null,
    h("div", { class: "stats" }, [
      stat(formatXp(estimate.xpPerHour != null ? estimate.xpPerHour : card.xpPerHour), "XP/h while hunting"),
      stat(formatXp(estimate.rewardXpPerHour != null ? estimate.rewardXpPerHour : photoReward), "Task reward per hour"),
      stat((estimate.perHour || photoRate) ? Math.round(estimate.perHour || photoRate).toLocaleString() : "—", "Kills an hour")
    ])
  );
}

function upload(fileList) {
  if (!live) return;
  var files = Array.prototype.slice.call(fileList || []);
  if (!files.length) return;
  if (files.length > 8) {
    setStatus("Upload up to 8 photos at a time.");
    return;
  }
  var body = new FormData();
  files.forEach(function (file) { body.append("photos", file, file.name); });
  drop.classList.add("busy");
  dropTitle.textContent = "Reading the photo…";
  setStatus("");
  fetch("/api/read", { method: "POST", body: body }).then(function (res) {
    return res.json().then(function (payload) {
      if (!res.ok) throw new Error(payload.error || "Couldn't read the photo.");
      return payload;
    });
  }).then(function (payload) {
    (payload.cards || []).forEach(function (card) {
      card.taskCreature = card.creature;
      pending.unshift(card);
    });
    renderAnswers();
    if (answersEl.firstChild) answersEl.firstChild.scrollIntoView({ behavior: "smooth", block: "start" });
    var first = payload.cards && payload.cards[0];
    if (first && first.estimate && first.estimate.estMinutes) {
      var summary = first.estimate;
      setStatus(first.creature + ": " + formatMinutes(summary.estMinutes) + ".", true);
    } else if (first && first.creature) {
      setStatus(first.creature + " isn't in the time log yet.", true);
    }
  }).catch(function (err) {
    setStatus(err.message);
  }).then(function () {
    drop.classList.remove("busy");
    dropTitle.textContent = "Drop photos here";
    fileInput.value = "";
  });
}

var dropping = false;
fileInput.addEventListener("change", function () {
  if (dropping) return;
  upload(fileInput.files);
});

["dragenter", "dragover"].forEach(function (name) {
  window.addEventListener(name, function (event) {
    event.preventDefault();
    drop.classList.add("hot");
  });
});
window.addEventListener("dragleave", function (event) {
  if (!event.relatedTarget) drop.classList.remove("hot");
});
window.addEventListener("drop", function (event) {
  event.preventDefault();
  drop.classList.remove("hot");
  if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length) {
    dropping = true;
    upload(event.dataTransfer.files);
    window.setTimeout(function () { dropping = false; }, 500);
  }
});

document.getElementById("add").addEventListener("click", function () {
  adding = true;
  renderDetail();
  detailEl.scrollIntoView({ behavior: "smooth", block: "start" });
});

loadCreatures().catch(function (err) { setStatus(err.message); });
fetch("community.json").then(function (res) { return res.json(); }).then(function (body) {
  community = body.creatures || {};
  renderDetail();
}).catch(function () {});
