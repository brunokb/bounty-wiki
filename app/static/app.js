var creatures = [];
var selected = null;
var pending = [];
var adding = false;
var live = true;

var drop = document.getElementById("drop");
var fileInput = document.getElementById("file");
var cameraInput = document.getElementById("camera");
var dropTitle = document.getElementById("drop-title");
var statusEl = document.getElementById("status");
var answersEl = document.getElementById("answers");
var rowsEl = document.getElementById("rows");
var detailEl = document.getElementById("detail");
var pickEl = document.getElementById("pick");
var community = {};
var lang = "pt";
var dropMode = "ready";

var I18N = {
  en: {
    title: "Bounty Wiki",
    tag: "RubinOT weekly tasks",
    headline: "How long is this task?",
    intro: "Add the bounty task photo for the creature and the reward, and the hunt analyser for the time and the creatures killed. Choose the photos on a computer, or take a picture with your phone. That is the kills per hour, and the task time comes from it.",
    dropTitle: "Add a hunt",
    dropSub: "Bounty task and hunt analyser. Choose the photos on this computer, or take a picture with your phone.",
    choosePhotos: "Choose photos",
    takePhoto: "Take a photo",
    dropReading: "Reading the photo…",
    dropSaved: "Saved hunts",
    dropSavedSub: "This public page shows the saved log. New photos are read in the copy that runs on your computer.",
    yourTasks: "Your tasks",
    addHunt: "Add a hunt",
    colCreature: "Creature",
    colTask: "Task",
    colTime: "Time",
    colKills: "Kills/h",
    colXp: "XP/h hunting",
    colReward: "Reward / h",
    colHunts: "Hunts",
    footnote: "Kills per hour come from the hunt analyser: creatures killed divided by the session time. The task time scales that pace to the task size. Reward per hour is the bounty XP spread over that time. Spot names, community pace, and profit come from public solo hunts. kk means one million XP.",
    emptyTable: "No hunts yet. Add the bounty task photo and the hunt analyser.",
    emptyDetail: "Your log will show each creature's time and XP per hour here.",
    noPace: "No pace yet",
    forKills: "For {kills} kills, from {rate} an hour.",
    rateOnly: "{rate} kills an hour. No task size saved for this creature yet.",
    noAnalyser: "No hunt analyser for this creature yet.",
    statXp: "XP/h while hunting",
    statReward: "Task reward per hour",
    statKills: "Kills an hour",
    task: "Task",
    fromAnalyser: "From the analyser",
    paceOne: "{kills} kills in {time} · {rate} an hour.",
    paceMany: "{n} hunts, {kills} kills in {time} · {rate} an hour.",
    spread: "Your hunts for this size run from {a} to {b}.",
    community: "Community solo hunts average {rate} an hour at {spot} ({hunts} hunts, about {profit} profit an hour).",
    yourPace: " Your analyser is {rate} an hour.",
    slower: " {spot} is slower at {rate} an hour, with about {profit} profit.",
    rolls: " The task board rolls this creature as {list}.",
    or: "or",
    example: "Example",
    close: "Close",
    addHuntExample: "Send these two photos to add a hunt. The hunt analyser gives the time and the creatures killed. The task window gives the creature, the size, and the reward. The log is filled from those photos alone.",
    addHuntAlt: "Hunt analyser beside the bounty task window",
    chooseExample: "The task board offers three creatures, like this. Pick the fastest finish or the best XP per hour.",
    chooseAlt: "RubinOT bounty window with three creatures to choose from",
    fastest: "Fastest finish",
    bestBounty: "Best bounty per hour",
    bestHunt: "Best hunt XP per hour",
    during: "during {name}",
    killsIn: "{kills} kills in {time}",
    perHour: "{rate}/h",
    taskSizeBit: "task {n}",
    xpBit: "{xp} XP/h",
    rewardBit: "{xp} reward",
    killsWord: "kills",
    edit: "Edit",
    delete: "Delete",
    confirm: "Confirm",
    cancel: "Cancel",
    editCreature: "Edit {name}",
    creature: "Creature",
    difficulty: "Difficulty",
    minutes: "Minutes",
    killsInHunt: "Kills in the hunt",
    taskSize: "Task size",
    xpPerHour: "XP per hour",
    rewardXp: "Task reward XP",
    note: "Note",
    saveChanges: "Save changes",
    saveHunt: "Save hunt",
    updated: "Updated.",
    savedName: "Saved {name}.",
    removed: "Removed.",
    wentWrong: "Something went wrong.",
    couldntLoad: "Couldn't load the log.",
    couldntRead: "Couldn't read the photo.",
    photoType: "This photo couldn't be opened. Use a JPEG or PNG, or take the picture with the camera button.",
    savedHere: "Saved {name} in this browser.",
    uploadLimit: "Upload up to 8 photos at a time.",
    unknown: "Unknown creature",
    notInLog: "Not in your log yet",
    matched: "Matched to your log",
    already: "Already in your log",
    knownNoPace: "In your log, no pace yet",
    fromPhoto: "From this photo",
    dropAnalyser: "Drop the hunt analyser. Its time and creatures killed become the kills per hour.",
    forKillsAt: "For {kills} kills, at {rate} an hour.",
    photoBefore: "From this photo, before it's saved. {kills} kills in {time}.",
    photoRate: "{kills} kills in {time}. Save it, and the next task photo will get a time.",
    photoRead: "The photo read as “{name}”.",
    alreadyButton: "Already in your log",
    saveToLog: "Save to my log",
    dismiss: "Dismiss",
    noPreview: "No preview",
    statusTime: "{name}: {time}.",
    statusMissing: "{name} isn't in the time log yet.",
    alreadyLoggedStatus: "{name} was already in the log. The time above is from that hunt.",
    diffBeginner: "Beginner",
    diffAdept: "Adept",
    diffExpert: "Expert",
    diffMaster: "Master"
  },
  pt: {
    title: "Bounty Wiki",
    tag: "Tarefas semanais do RubinOT",
    headline: "Quanto tempo leva esta tarefa?",
    intro: "Adicione a foto da tarefa para a criatura e a recompensa, e o hunt analyser para o tempo e as criaturas mortas. Escolha as fotos no computador ou tire uma foto com o celular. Isso vira mortes por hora, e o tempo da tarefa sai daí.",
    dropTitle: "Adicionar uma hunt",
    dropSub: "Tarefa da bounty e hunt analyser. Escolha as fotos neste computador ou tire uma foto com o celular.",
    choosePhotos: "Escolher fotos",
    takePhoto: "Tirar foto",
    dropReading: "Lendo a foto…",
    dropSaved: "Hunts salvas",
    dropSavedSub: "Esta página pública mostra o registro salvo. Fotos novas são lidas na cópia que roda no seu computador.",
    yourTasks: "Suas tarefas",
    addHunt: "Adicionar uma hunt",
    colCreature: "Criatura",
    colTask: "Tarefa",
    colTime: "Tempo",
    colKills: "Mortes/h",
    colXp: "XP/h caçando",
    colReward: "Recompensa / h",
    colHunts: "Hunts",
    footnote: "Mortes por hora vêm do hunt analyser: criaturas mortas divididas pelo tempo da sessão. O tempo da tarefa aplica esse ritmo ao tamanho da tarefa. Recompensa por hora é o XP da bounty espalhado nesse tempo. Nome do spot, ritmo da comunidade e profit vêm de hunts solo públicas. kk significa um milhão de XP.",
    emptyTable: "Ainda não há hunts. Adicione a foto da tarefa e o hunt analyser.",
    emptyDetail: "Seu registro mostra aqui o tempo e o XP por hora de cada criatura.",
    noPace: "Sem ritmo ainda",
    forKills: "Para {kills} mortes, a {rate} por hora.",
    rateOnly: "{rate} mortes por hora. Ainda não há tamanho de tarefa para esta criatura.",
    noAnalyser: "Ainda não há hunt analyser para esta criatura.",
    statXp: "XP/h caçando",
    statReward: "Recompensa da tarefa por hora",
    statKills: "Mortes por hora",
    task: "Tarefa",
    fromAnalyser: "Do analyser",
    paceOne: "{kills} mortes em {time} · {rate} por hora.",
    paceMany: "{n} hunts, {kills} mortes em {time} · {rate} por hora.",
    spread: "Suas hunts deste tamanho vão de {a} a {b}.",
    community: "Hunts solo da comunidade ficam em média a {rate} por hora em {spot} ({hunts} hunts, cerca de {profit} de profit por hora).",
    yourPace: " Seu analyser está em {rate} por hora.",
    slower: " {spot} é mais lenta, a {rate} por hora, com cerca de {profit} de profit.",
    rolls: " O task board sorteia esta criatura como {list}.",
    or: "ou",
    example: "Exemplo",
    close: "Fechar",
    addHuntExample: "Envie estas duas fotos para adicionar uma hunt. O hunt analyser traz o tempo e as criaturas mortas. A janela da tarefa traz a criatura, o tamanho e a recompensa. O registro é preenchido só com elas.",
    addHuntAlt: "Hunt analyser ao lado da janela da tarefa de bounty",
    chooseExample: "O task board oferece três criaturas, como nesta foto. Escolha a que termina mais rápido ou a melhor XP por hora.",
    chooseAlt: "Janela de bounty do RubinOT com três criaturas para escolher",
    fastest: "Termina mais rápido",
    bestBounty: "Melhor bounty por hora",
    bestHunt: "Melhor XP de hunt por hora",
    during: "durante {name}",
    killsIn: "{kills} mortes em {time}",
    perHour: "{rate}/h",
    taskSizeBit: "tarefa {n}",
    xpBit: "{xp} XP/h",
    rewardBit: "{xp} de recompensa",
    killsWord: "mortes",
    edit: "Editar",
    delete: "Apagar",
    confirm: "Confirmar",
    cancel: "Cancelar",
    editCreature: "Editar {name}",
    creature: "Criatura",
    difficulty: "Dificuldade",
    minutes: "Minutos",
    killsInHunt: "Mortes na hunt",
    taskSize: "Tamanho da tarefa",
    xpPerHour: "XP por hora",
    rewardXp: "XP de recompensa da tarefa",
    note: "Nota",
    saveChanges: "Salvar alterações",
    saveHunt: "Salvar hunt",
    updated: "Atualizado.",
    savedName: "{name} salvo.",
    removed: "Removido.",
    wentWrong: "Algo deu errado.",
    couldntLoad: "Não deu para carregar o registro.",
    couldntRead: "Não deu para ler a foto.",
    photoType: "Não deu para abrir esta foto. Use JPEG ou PNG, ou tire a foto com o botão da câmera.",
    savedHere: "{name} salvo neste navegador.",
    uploadLimit: "Envie até 8 fotos por vez.",
    unknown: "Criatura desconhecida",
    notInLog: "Ainda não está no registro",
    matched: "Encontrada no registro",
    already: "Já está no registro",
    knownNoPace: "No registro, ainda sem ritmo",
    fromPhoto: "Desta foto",
    dropAnalyser: "Solte o hunt analyser. O tempo e as criaturas mortas viram mortes por hora.",
    forKillsAt: "Para {kills} mortes, a {rate} por hora.",
    photoBefore: "Desta foto, antes de salvar. {kills} mortes em {time}.",
    photoRate: "{kills} mortes em {time}. Salve, e a próxima foto de tarefa ganha um tempo.",
    photoRead: "A foto leu “{name}”.",
    alreadyButton: "Já está no registro",
    saveToLog: "Salvar no meu registro",
    dismiss: "Dispensar",
    noPreview: "Sem prévia",
    statusTime: "{name}: {time}.",
    statusMissing: "{name} ainda não está no registro de tempo.",
    alreadyLoggedStatus: "{name} já estava no registro. O tempo acima vem dessa hunt.",
    diffBeginner: "Iniciante",
    diffAdept: "Adepto",
    diffExpert: "Experiente",
    diffMaster: "Mestre"
  }
};

function t(key) {
  var pack = I18N[lang] || I18N.en;
  return pack[key] != null ? pack[key] : (I18N.en[key] || key);
}

function tf(key, vars) {
  var text = t(key);
  Object.keys(vars || {}).forEach(function (name) {
    text = text.split("{" + name + "}").join(vars[name]);
  });
  return text;
}

function labelDifficulty(name) {
  var key = { beginner: "diffBeginner", adept: "diffAdept", expert: "diffExpert", master: "diffMaster" }[String(name || "").toLowerCase()];
  return key ? t(key) : (name || "");
}

function refreshChrome() {
  document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
  document.title = t("title");
  document.querySelectorAll("[data-i18n]").forEach(function (node) {
    node.textContent = t(node.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-alt]").forEach(function (node) {
    node.alt = t(node.getAttribute("data-i18n-alt"));
  });
  var pop = document.getElementById("example-pop");
  if (pop && pop.open) fillExample(pop.getAttribute("data-example"));
  document.querySelectorAll(".flag").forEach(function (button) {
    button.classList.toggle("on", button.getAttribute("data-lang") === lang);
    button.setAttribute("aria-pressed", button.getAttribute("data-lang") === lang ? "true" : "false");
  });
  if (!dropTitle) return;
  var sub = drop.querySelector(".drop-sub");
  if (dropMode === "reading") {
    dropTitle.textContent = t("dropReading");
  } else if (dropMode === "saved") {
    dropTitle.textContent = t("dropSaved");
    if (sub) sub.textContent = t("dropSavedSub");
  }
}

function setLang(next, paint) {
  lang = next === "pt" ? "pt" : "en";
  try { localStorage.setItem("bounty-lang", lang); } catch (err) {}
  refreshChrome();
  if (!paint) return;
  renderTable();
  renderDetail();
  renderPick();
  renderAnswers();
}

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
      if (!res.ok) throw new Error(body.error || t("wentWrong"));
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
  return date.toLocaleDateString(lang === "pt" ? "pt-BR" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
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
  var vars = { kills: summary.huntKills.toLocaleString(), time: formatMinutes(summary.huntMinutes), rate: rate };
  if (summary.samples === 1) return tf("paceOne", vars);
  vars.n = summary.samples;
  return tf("paceMany", vars);
}

function localRuns() {
  try {
    var raw = localStorage.getItem("bounty-local-runs");
    var list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (err) {
    return [];
  }
}

function rememberLocal(card) {
  var list = localRuns();
  list.unshift({
    localId: "local-" + Date.now(),
    creature: card.creature,
    difficulty: card.difficulty || "",
    kills: card.kills,
    killsRequired: card.killsRequired,
    minutes: card.minutes,
    xpPerHour: card.xpPerHour,
    rewardXp: card.rewardXp,
    monsters: card.monsters || [],
    createdAt: new Date().toISOString()
  });
  localStorage.setItem("bounty-local-runs", JSON.stringify(list.slice(0, 40)));
}

function samplesOf(item) {
  var samples = [];
  (item.runs || []).forEach(function (run) {
    var got = run.owns === false ? run.paceKills : run.kills;
    if (got && run.minutes) {
      samples.push({
        minutes: run.minutes,
        kills: got,
        xpPerHour: run.xpPerHour,
        killsRequired: run.owns === false ? null : run.killsRequired,
        rewardXp: run.owns === false ? null : run.rewardXp
      });
    }
  });
  return samples;
}

function rebuildSummary(item) {
  if (!window.BountyRead) return;
  item.summary = BountyRead.project(samplesOf(item));
}

function creatureNamed(name) {
  var key = (name || "").toLowerCase();
  return creatures.filter(function (item) { return item.creature.toLowerCase() === key; })[0] || null;
}

function ensureCreature(name) {
  var item = creatureNamed(name);
  if (item) return item;
  item = { creature: name, difficulty: null, latest: "", summary: {}, runs: [] };
  creatures.unshift(item);
  return item;
}

function addStoredRun(run) {
  if (!run || !run.creature) return;
  var item = ensureCreature(run.creature);
  if (run.createdAt && run.createdAt > (item.latest || "")) item.latest = run.createdAt;
  if (run.difficulty) item.difficulty = run.difficulty;
  item.runs.unshift({
    id: run.localId,
    creature: run.creature,
    difficulty: run.difficulty,
    kills: run.kills,
    killsRequired: run.killsRequired,
    minutes: run.minutes,
    xpPerHour: run.xpPerHour,
    rewardXp: run.rewardXp,
    monsters: run.monsters || [],
    createdAt: run.createdAt,
    owns: true,
    paceKills: run.kills,
    local: true
  });
  (run.monsters || []).forEach(function (monster) {
    if (!monster.name || monster.name.toLowerCase() === run.creature.toLowerCase()) return;
    var other = ensureCreature(monster.name);
    if (run.createdAt && run.createdAt > (other.latest || "")) other.latest = run.createdAt;
    other.runs.unshift({
      id: run.localId,
      creature: run.creature,
      minutes: run.minutes,
      xpPerHour: run.xpPerHour,
      monsters: run.monsters || [],
      createdAt: run.createdAt,
      owns: false,
      paceKills: monster.kills,
      local: true
    });
    rebuildSummary(other);
  });
  rebuildSummary(item);
}

function foldLocalRuns() {
  localRuns().slice().reverse().forEach(addStoredRun);
  creatures.sort(function (a, b) { return (b.latest || "").localeCompare(a.latest || ""); });
  creatures.sort(function (a, b) {
    return ((a.summary && a.summary.taskKills) ? 0 : 1) - ((b.summary && b.summary.taskKills) ? 0 : 1);
  });
}

function readContext() {
  return {
    names: creatures.map(function (item) { return item.creature; }),
    runsFor: function (name) {
      var item = creatureNamed(name);
      if (!item) return [];
      return (item.runs || []).filter(function (run) { return run.owns !== false; }).map(function (run) {
        return {
          minutes: run.minutes,
          kills: run.kills,
          xpPerHour: run.xpPerHour,
          killsRequired: run.killsRequired,
          rewardXp: run.rewardXp
        };
      });
    }
  };
}

function applyCreatures(body) {
  creatures = body.creatures || [];
  if (!live) foldLocalRuns();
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
}

function loadCreatures() {
  return api("/api/creatures").then(applyCreatures).catch(function () {
    return fetch("creatures.json").then(function (res) {
      if (!res.ok) throw new Error(t("couldntLoad"));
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
    var row = h("tr", null, [h("td", { colspan: "7", class: "empty" }, [t("emptyTable")])]);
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
      h("td", null, [summary.taskKills ? summary.taskKills.toLocaleString() + " " + t("killsWord") : "—", item.difficulty ? h("div", { class: "hint" }, [labelDifficulty(item.difficulty)]) : null]),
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
    detailEl.append(h("p", { class: "empty" }, [t("emptyDetail")]));
    return;
  }
  var summary = item.summary || {};
  var headTime = summary.estMinutes ? formatMinutes(summary.estMinutes) : summary.perHour ? Math.round(summary.perHour).toLocaleString() + "/h" : t("noPace");
  var note;
  if (summary.estMinutes) {
    note = tf("forKills", { kills: summary.taskKills.toLocaleString(), rate: Math.round(summary.perHour).toLocaleString() });
  } else if (summary.perHour) {
    note = tf("rateOnly", { rate: Math.round(summary.perHour).toLocaleString() });
  } else {
    note = t("noAnalyser");
  }
  var stats = h("div", { class: "stats" }, [
    stat(formatXp(summary.xpPerHour), t("statXp")),
    stat(formatXp(summary.rewardXpPerHour), t("statReward")),
    stat(summary.perHour ? Math.round(summary.perHour).toLocaleString() : "—", t("statKills"))
  ]);
  var list = h("ul", { class: "runs" });
  item.runs.forEach(function (run) {
    list.append(runRow(run, item.creature));
  });
  detailEl.append(h("div", { class: "panel" }, [
    h("div", { class: "mob" }, [
      sprite(item.creature, true),
      h("div", null, [
        h("p", { class: "kicker" }, [item.difficulty ? labelDifficulty(item.difficulty) : (summary.taskKills ? t("task") : t("fromAnalyser"))]),
        h("h2", null, [item.creature])
      ])
    ]),
    h("p", { class: summary.estMinutes || summary.perHour ? "time" : "time quiet" }, [headTime]),
    h("p", { class: "time-note" }, [note]),
    h("p", { class: "why" }, [paceLine(summary)]),
    communityLine(item.creature, summary.perHour),
    summary.spread ? h("p", { class: "why" }, [tf("spread", { a: formatMinutes(summary.spread[0]), b: formatMinutes(summary.spread[1]) })]) : null,
    stats,
    list
  ]));
}

function communityLine(name, yourRate) {
  var entry = community[name];
  if (!entry || !(entry.spots || []).length) return null;
  var spot = entry.spots[0];
  var text = tf("community", {
    rate: Math.round(spot.killsPerHour).toLocaleString(),
    spot: spot.name,
    hunts: spot.hunts,
    profit: formatXp(spot.profitPerHour)
  });
  if (yourRate) text += tf("yourPace", { rate: Math.round(yourRate).toLocaleString() });
  var alt = entry.spots[1];
  if (alt && alt.profitPerHour >= spot.profitPerHour * 1.5 && alt.killsPerHour < spot.killsPerHour * 0.75) {
    text += tf("slower", { spot: alt.name, rate: Math.round(alt.killsPerHour).toLocaleString(), profit: formatXp(alt.profitPerHour) });
  }
  if (entry.difficulties && entry.difficulties.length) {
    text += tf("rolls", { list: entry.difficulties.map(labelDifficulty).join(" " + t("or") + " ") });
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
    pickCard(t("fastest"), fastest, formatMinutes(fastest.summary.estMinutes)),
    bounty ? pickCard(t("bestBounty"), bounty, formatXp(bounty.summary.rewardXpPerHour) + "/h") : null,
    hunt ? pickCard(t("bestHunt"), hunt, formatXp(hunt.summary.xpPerHour) + "/h") : null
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
  if (!owns && run.creature) bits.push(tf("during", { name: run.creature }));
  if (run.minutes && kills) {
    bits.push(tf("killsIn", { kills: kills.toLocaleString(), time: formatMinutes(run.minutes) }));
    bits.push(tf("perHour", { rate: Math.round(kills / run.minutes * 60).toLocaleString() }));
  }
  if (owns && run.killsRequired) bits.push(tf("taskSizeBit", { n: Number(run.killsRequired).toLocaleString() }));
  if (owns && run.xpPerHour) bits.push(tf("xpBit", { xp: formatXp(run.xpPerHour) }));
  if (owns && run.rewardXp) bits.push(tf("rewardBit", { xp: formatXp(run.rewardXp) }));
  return h("li", null, [
    h("div", { class: "run-main" }, [
      h("div", null, [bits.filter(Boolean).join(" · ")]),
      run.note ? h("div", { class: "hint" }, [run.note]) : null
    ]),
    h("div", { class: "run-actions" }, [
      owns && live ? h("button", { class: "ghost", type: "button", onclick: function () { openEditor(run); } }, [t("edit")]) : null,
      owns && live ? h("button", { class: "textish", type: "button", onclick: function (event) { removeRun(run, event.currentTarget); } }, [t("delete")]) : null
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
  var title = run ? tf("editCreature", { name: run.creature }) : t("addHunt");
  form.append(
    h("div", { class: "detail-head" }, [
      h("div", { class: "mob" }, [run ? sprite(run.creature, true) : null, h("h2", null, [title])]),
      h("button", { class: "textish", type: "button", onclick: function () { adding = false; renderDetail(); } }, [t("cancel")])
    ]),
    field(t("creature"), run ? run.creature : "", { name: "creature", required: "true" }),
    field(t("difficulty"), run ? run.difficulty || "" : "Master", { name: "difficulty" }),
    field(t("minutes"), run && run.minutes != null ? run.minutes : "", { name: "minutes", inputmode: "decimal" }),
    field(t("killsInHunt"), run && run.kills != null ? run.kills : "", { name: "kills", inputmode: "numeric" }),
    field(t("taskSize"), run && run.killsRequired != null ? run.killsRequired : "", { name: "killsRequired", inputmode: "numeric" }),
    field(t("xpPerHour"), run && run.xpPerHour != null ? Number(run.xpPerHour).toLocaleString("en-US") : "", { name: "xpPerHour" }),
    field(t("rewardXp"), run && run.rewardXp != null ? Number(run.rewardXp).toLocaleString("en-US") : "", { name: "rewardXp" }),
    field(t("note"), run ? run.note || "" : "", { name: "note", wide: true })
  );
  var save = h("button", { class: "solid", type: "submit" }, [run ? t("saveChanges") : t("saveHunt")]);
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
        setStatus(run ? t("updated") : tf("savedName", { name: selected }), true);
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
    button.textContent = t("confirm");
    window.setTimeout(function () {
      if (button.getAttribute("data-armed") === "1") {
        button.removeAttribute("data-armed");
        button.textContent = t("delete");
      }
    }, 4000);
    return;
  }
  api("/api/runs/" + run.id, { method: "DELETE" }).then(function () {
    setStatus(t("removed"), true);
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
  if (!photos.childNodes.length) photos.append(h("p", { class: "hint" }, [t("noPreview")]));
  var verdict = h("div", { class: "verdict" });
  fillVerdict(verdict, card);
  var fields = h("div", { class: "fields" });
  fields.append(
    labeled(t("creature"), input("creature", card.creature || "")),
    labeled(t("difficulty"), input("difficulty", card.difficulty || "")),
    labeled(t("taskSize"), input("killsRequired", card.killsRequired != null ? card.killsRequired : "")),
    labeled(t("minutes"), input("minutes", card.minutes != null ? card.minutes : "")),
    labeled(t("killsInHunt"), input("kills", card.kills != null ? card.kills : "")),
    labeled(t("xpPerHour"), input("xpPerHour", card.xpPerHour != null ? Number(card.xpPerHour).toLocaleString("en-US") : "")),
    labeled(t("rewardXp"), input("rewardXp", card.rewardXp != null ? Number(card.rewardXp).toLocaleString("en-US") : ""))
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
  var save = h("button", { class: "solid", type: "button" }, [card.alreadyLogged ? t("alreadyButton") : t("saveToLog")]);
  save.disabled = !!card.alreadyLogged;
  var note = h("p", { class: "save-note" });
  save.addEventListener("click", function () {
    readCard(card, article);
    save.disabled = true;
    if (!live) {
      rememberLocal(card);
      selected = card.creature;
      pending.splice(index, 1);
      renderAnswers();
      setStatus(tf("savedHere", { name: card.creature }), true);
      loadCreatures();
      return;
    }
    api("/api/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cardPayload(card))
    }).then(function (body) {
      if (body.duplicate) setStatus(tf("alreadyLoggedStatus", { name: card.creature }), true);
      else setStatus(tf("savedName", { name: body.creature || card.creature }), true);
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
  }, [t("dismiss")]);
  fields.addEventListener("input", function () {
    readCard(card, article);
    card.dirty = true;
    save.disabled = false;
    save.textContent = t("saveToLog");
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
  save.textContent = t("saveToLog");
  var verdict = article.querySelector(".verdict");
  scheduleEstimate(card, verdict);
}

function scheduleEstimate(card, verdict) {
  window.clearTimeout(card._timer);
  card._timer = window.setTimeout(function () {
    if (!live && window.BountyRead) {
      var copy = Object.assign({}, card);
      BountyRead.decorate(copy, readContext());
      card.estimate = copy.estimate;
      if (copy.renamedFrom) card.renamedFrom = copy.renamedFrom;
      fillVerdict(verdict, card);
      return;
    }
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
  var name = card.creature || t("unknown");
  var photoMinutes = card.kills && card.minutes && card.killsRequired ? card.killsRequired * card.minutes / card.kills : null;
  var photoRate = card.kills && card.minutes ? card.kills / card.minutes * 60 : null;
  var photoReward = photoMinutes && card.rewardXp ? card.rewardXp / photoMinutes * 60 : null;
  var mobLine = (card.monsters || []).length && card.minutes ? card.monsters.map(function (monster) {
    return monster.name + " " + Math.round(monster.kills / card.minutes * 60).toLocaleString() + "/h";
  }).join(" · ") : "";
  var kicker = t("notInLog");
  if (card.renamedFrom) kicker = t("matched");
  else if (estimate.samples) kicker = t("already");
  else if (estimate.known) kicker = t("knownNoPace");
  else if (photoMinutes || photoRate) kicker = t("fromPhoto");
  var timeText = t("noPace");
  var timeClass = "time quiet";
  var note = t("dropAnalyser");
  if (estimate.estMinutes) {
    timeText = formatMinutes(estimate.estMinutes);
    timeClass = "time";
    note = tf("forKillsAt", { kills: Number(estimate.taskKills).toLocaleString(), rate: Math.round(estimate.perHour).toLocaleString() });
  } else if (photoMinutes && !estimate.samples) {
    timeText = formatMinutes(photoMinutes);
    timeClass = "time";
    note = tf("photoBefore", { kills: Number(card.kills).toLocaleString(), time: formatMinutes(card.minutes) });
  } else if (photoRate && !estimate.samples) {
    timeText = Math.round(photoRate).toLocaleString() + "/h";
    timeClass = "time";
    note = tf("photoRate", { kills: Number(card.kills).toLocaleString(), time: formatMinutes(card.minutes) });
  }
  var taskBits = [];
  if (card.difficulty) taskBits.push(labelDifficulty(card.difficulty));
  if (card.killsRequired) taskBits.push(Number(card.killsRequired).toLocaleString() + " " + t("killsWord"));
  if (card.rewardXp) taskBits.push(tf("rewardBit", { xp: formatXp(card.rewardXp) }));
  verdict.append(
    h("div", { class: "mob" }, [
      sprite(card.creature, true),
      h("div", null, [
        h("p", { class: "kicker" }, [kicker]),
        h("h2", null, [name])
      ])
    ]),
    taskBits.length ? h("p", { class: "taskline" }, [taskBits.join(" · ")]) : null,
    card.renamedFrom ? h("p", { class: "hint" }, [tf("photoRead", { name: card.renamedFrom })]) : null,
    h("p", { class: timeClass }, [timeText]),
    h("p", { class: "time-note" }, [note]),
    estimate.samples ? h("p", { class: "why" }, [paceLine(estimate)]) : null,
    mobLine ? h("p", { class: "why" }, [mobLine]) : null,
    estimate.spread ? h("p", { class: "why" }, [tf("spread", { a: formatMinutes(estimate.spread[0]), b: formatMinutes(estimate.spread[1]) })]) : null,
    h("div", { class: "stats" }, [
      stat(formatXp(estimate.xpPerHour != null ? estimate.xpPerHour : card.xpPerHour), t("statXp")),
      stat(formatXp(estimate.rewardXpPerHour != null ? estimate.rewardXpPerHour : photoReward), t("statReward")),
      stat((estimate.perHour || photoRate) ? Math.round(estimate.perHour || photoRate).toLocaleString() : "—", t("statKills"))
    ])
  );
}

function finishRead(cards) {
  (cards || []).forEach(function (card) {
    card.taskCreature = card.creature;
    pending.unshift(card);
  });
  renderAnswers();
  if (answersEl.firstChild) answersEl.firstChild.scrollIntoView({ behavior: "smooth", block: "start" });
  var first = (cards || []).filter(function (card) { return card.creature; })[0] || (cards && cards[0]);
  if (first && first.estimate && first.estimate.estMinutes) {
    setStatus(tf("statusTime", { name: first.creature, time: formatMinutes(first.estimate.estMinutes) }), true);
  } else if (first && first.creature) {
    setStatus(tf("statusMissing", { name: first.creature }), true);
  }
}

function readInBrowser(files) {
  drop.classList.add("busy");
  dropMode = "reading";
  refreshChrome();
  setStatus(t("dropReading"));
  return BountyRead.readFiles(files, readContext(), {
    onProgress: function (message) {
      if (message && message.status === "recognizing text" && message.progress) {
        setStatus(t("dropReading") + " " + Math.round(message.progress * 100) + "%");
      }
    }
  }).then(function (cards) {
    finishRead(cards);
  }).catch(function (err) {
    setStatus(err && err.name === "PhotoType" ? t("photoType") : t("couldntRead"));
  }).then(function () {
    drop.classList.remove("busy");
    dropMode = "ready";
    refreshChrome();
    fileInput.value = "";
    cameraInput.value = "";
  });
}

function upload(fileList) {
  var files = Array.prototype.slice.call(fileList || []);
  if (!files.length) return;
  if (files.length > 8) {
    setStatus(t("uploadLimit"));
    return;
  }
  if (!live) {
    readInBrowser(files);
    return;
  }
  var body = new FormData();
  files.forEach(function (file) { body.append("photos", file, file.name); });
  drop.classList.add("busy");
  dropMode = "reading";
  refreshChrome();
  setStatus("");
  fetch("/api/read", { method: "POST", body: body }).then(function (res) {
    return res.json().then(function (payload) {
      if (!res.ok) throw new Error(payload.error || t("couldntRead"));
      return payload;
    });
  }).then(function (payload) {
    finishRead(payload.cards || []);
  }).catch(function () {
    return readInBrowser(files);
  }).then(function () {
    drop.classList.remove("busy");
    dropMode = "ready";
    refreshChrome();
    fileInput.value = "";
    cameraInput.value = "";
  });
}

var dropping = false;
function onPicked(event) {
  if (dropping) return;
  upload(event.target.files);
}
fileInput.addEventListener("change", onPicked);
cameraInput.addEventListener("change", onPicked);
document.getElementById("choose").addEventListener("click", function () {
  fileInput.click();
});
document.getElementById("snap").addEventListener("click", function () {
  cameraInput.click();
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
  drop.scrollIntoView({ behavior: "smooth", block: "center" });
  drop.classList.add("hot");
  window.setTimeout(function () { drop.classList.remove("hot"); }, 2400);
});

var EXAMPLES = {
  addhunt: { src: "addhunt.jpg", alt: "addHuntAlt", cap: "addHuntExample" },
  choose: { src: "choose.jpg", alt: "chooseAlt", cap: "chooseExample" }
};

function fillExample(name) {
  var item = EXAMPLES[name];
  var pop = document.getElementById("example-pop");
  var img = document.getElementById("example-img");
  if (!item || !pop || !img) return;
  pop.setAttribute("data-example", name);
  img.src = item.src;
  img.alt = t(item.alt);
  document.getElementById("example-cap").textContent = t(item.cap);
}

function openExample(name) {
  fillExample(name);
  var pop = document.getElementById("example-pop");
  if (pop && !pop.open) pop.showModal();
}

document.querySelectorAll("[data-example]").forEach(function (button) {
  button.addEventListener("click", function () {
    openExample(button.getAttribute("data-example"));
  });
});
var examplePop = document.getElementById("example-pop");
document.getElementById("example-close").addEventListener("click", function () {
  examplePop.close();
});
examplePop.addEventListener("click", function (event) {
  if (event.target === examplePop) examplePop.close();
});

document.querySelectorAll(".flag").forEach(function (button) {
  button.addEventListener("click", function () {
    setLang(button.getAttribute("data-lang"), true);
  });
});
var storedLang = "";
try { storedLang = localStorage.getItem("bounty-lang") || ""; } catch (err) {}
setLang(storedLang === "pt" || storedLang === "en" ? storedLang : "pt", false);

loadCreatures().catch(function (err) { setStatus(err.message); });
fetch("community.json").then(function (res) { return res.json(); }).then(function (body) {
  community = body.creatures || {};
  renderDetail();
}).catch(function () {});
