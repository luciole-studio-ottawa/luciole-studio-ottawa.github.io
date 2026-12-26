// The guided camera. Light, angle and steadiness are measured on the phone; nothing leaves it until "Send".
(function () {
  var API = "https://qckmsqyuttipuovmtwxy.supabase.co", KEY = "sb_publishable_QEFxqv7Ui0KV54iJTTxeqg_wXFlsWcF"; // public key: it can send, never read
  var FALLBACK = { en: "https://tally.so/r/Qo0jy7", fr: "https://tally.so/r/9Nlx5Q" };
  var $ = function (i) { return document.getElementById(i); };
  var fr = function () { return document.documentElement.getAttribute("data-lang") === "fr"; };
  var L = function (p) { return p[fr() ? 1 : 0]; };
  var NAMES = [["Hero shot", "Plan vedette"], ["Macro", "Macro"], ["Action shot", "Plan d'action"], ["Establishing shot", "Plan d'ensemble"], ["Signature shot", "Plan signature"]];
  // what to show, how to stand, camera angle below the horizon, tolerance, frame [type, width, height], distance
  var one = ["The one thing only you have.", "La chose que vous seul avez."];
  var SHOTS = {
    food: [
      [["Your best seller.", "Votre plat le plus vendu."], ["Next to a window, one arm away.", "Près d'une fenêtre, à un bras de distance."], 38, 14, ["e", .84, .62], 1],
      [["The texture.", "La texture."], ["Come close and fill the circle.", "Approchez et remplissez le cercle."], 42, 22, ["e", .74, .74], 0],
      [["Hands at work.", "Des mains au travail."], ["Someone pours or slices while you shoot.", "Quelqu'un verse ou tranche pendant que vous photographiez."], 22, 16, ["r", .82, 1.05], 1],
      [["Your room.", "Votre salle."], ["Back to the wall, lights on.", "Dos au mur, lumières allumées."], 2, 9, ["r", .9, 1.3], 2],
      [one, ["Trust your eye.", "Fiez-vous à votre œil."], null, 0, ["r", .82, 1.1], 1]],
    beauty: [
      [["A finished look.", "Un résultat fini."], ["Facing a window, one step away.", "Face à une fenêtre, à un pas."], 4, 12, ["e", .7, .92], 1],
      [["The detail.", "Le détail."], ["Come close and fill the circle.", "Approchez et remplissez le cercle."], 25, 30, ["e", .74, .74], 0],
      [["Your hands, your tools.", "Vos mains, vos outils."], ["Someone else holds the phone.", "Quelqu'un d'autre tient le téléphone."], 12, 16, ["r", .82, 1.05], 1],
      [["Your chair.", "Votre fauteuil."], ["Step back, lights on.", "Reculez, lumières allumées."], 2, 9, ["r", .9, 1.3], 2],
      [one, ["Trust your eye.", "Fiez-vous à votre œil."], null, 0, ["r", .82, 1.1], 1]],
    shop: [
      [["The piece people reach for.", "L'article qu'on prend en premier."], ["Alone, next to a window, one arm away.", "Seul, près d'une fenêtre, à un bras."], 22, 14, ["r", .74, .92], 1],
      [["The material.", "La matière."], ["Come close and fill the circle.", "Approchez et remplissez le cercle."], 35, 25, ["e", .74, .74], 0],
      [["Hands at work.", "Des mains au travail."], ["Fold, wrap or hand over the bag.", "Pliez, emballez ou tendez le sac."], 20, 16, ["r", .82, 1.05], 1],
      [["Your storefront.", "Votre vitrine."], ["Straight on, from across the sidewalk.", "Bien en face, de l'autre côté du trottoir."], 0, 9, ["r", .9, 1.2], 2],
      [one, ["Trust your eye.", "Fiez-vous à votre œil."], null, 0, ["r", .82, 1.1], 1]],
    service: [
      [["A finished job.", "Un travail terminé."], ["Light behind you, two steps away.", "La lumière derrière vous, à deux pas."], 12, 14, ["r", .84, 1], 1],
      [["The detail you're proud of.", "Le détail dont vous êtes fier."], ["Come close and fill the circle.", "Approchez et remplissez le cercle."], 30, 30, ["e", .74, .74], 0],
      [["Hands and tool, mid-job.", "Mains et outil, en plein travail."], ["Someone else holds the phone.", "Quelqu'un d'autre tient le téléphone."], 18, 18, ["r", .82, 1.05], 1],
      [["Your shop, or your vehicle.", "Votre atelier ou votre véhicule."], ["Step back until all of it fits.", "Reculez jusqu'à tout voir."], 2, 9, ["r", .9, 1.1], 2],
      [one, ["Trust your eye.", "Fiez-vous à votre œil."], null, 0, ["r", .82, 1.1], 1]]
  };
  var kind = "food", cur = 0, photos = [null, null, null, null, null], extra = [], stream = null, timer = null, tilt = null, prev = null, state = null, single = false, mood = "", sid = null, sentFiles = {}, fails = 0, lastFocus = null;
  var pkg = { "#fireside": "Fireside", "#spark": "Spark", "#glow": "Glow", "#grand-moment": "Grand Moment" }[location.hash] || null;
  if (pkg) { $("pkg").textContent = pkg; $("pkg").hidden = false; }
  var video = $("v"), cam = $("cam"), probe = document.createElement("canvas"); probe.width = 48; probe.height = 64;
  var px = probe.getContext("2d", { willReadFrequently: true });

  document.querySelectorAll("[data-kind]").forEach(function (b) { b.addEventListener("click", function () {
    kind = b.dataset.kind; document.querySelectorAll("[data-kind]").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); }); cards(); }); });

  function onTilt(e) {
    if (e.beta == null) return;
    var b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
    tilt = { down: Math.asin(Math.max(-1, Math.min(1, Math.cos(b) * Math.cos(g)))) * 180 / Math.PI, roll: Math.atan2(Math.cos(b) * Math.sin(g), Math.sin(b)) * 180 / Math.PI };
  }
  function start() {
    lastFocus = document.activeElement; $("camerr").hidden = true;
    // iPhone asks for motion access only inside a tap
    try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(function () {}); } catch (e) {}
    window.addEventListener("deviceorientation", onTilt);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return noCam();
    $("go").disabled = true;
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1440 } } }).then(function (s) {
      stream = s; video.srcObject = s; return video.play().catch(function () {});
    }).then(function () {
      $("go").disabled = false; cam.hidden = false; document.body.classList.add("shooting"); clearInterval(timer); timer = setInterval(look, 220); brief();
    }).catch(noCam);
  }
  function noCam() { $("go").disabled = false; stop(); $("camerr").hidden = false; $("camerr").scrollIntoView({ block: "center" }); }
  function stop() {
    clearInterval(timer); timer = null; window.removeEventListener("deviceorientation", onTilt);
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; video.srcObject = null;
    cam.hidden = true; document.body.classList.remove("shooting"); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  var shot = function () { return SHOTS[kind][cur]; };
  function head() {
    $("shotname").textContent = (fr() ? "P" : "S") + (cur + 1) + "  " + L(NAMES[cur]);
    $("lights").innerHTML = photos.map(function (p, i) { return "<i class='" + (p ? "on" : i === cur ? "now" : "") + "'></i>"; }).join("");
  }
  // Side view: where to stand, how to hold the phone
  function stance(s) {
    var d = (s[2] == null ? 15 : s[2]) * Math.PI / 180, r = [62, 104, 168][s[5]], x = 246, y = s[5] === 2 ? 98 : 112, cx = x - r * Math.cos(d), cy = y - r * Math.sin(d), hx = cx - 26, a = d * 180 / Math.PI;
    var sp = Math.tan(.3) * r, nx = Math.sin(d), ny = -Math.cos(d);
    return "<svg viewBox='0 0 320 180' aria-hidden='true'><path d='M10 164H310' stroke='#3b6470' stroke-width='1.5'/>" +
      "<path d='M" + cx + " " + cy + "L" + (x + nx * sp) + " " + (y + ny * sp) + "L" + (x - nx * sp) + " " + (y - ny * sp) + "Z' fill='#f2a900' opacity='.2'/>" +
      (s[5] === 2 ? "<path d='M232 164V66h56v98M224 66h72l-8-16h-56z' fill='none' stroke='#f1f5f3' stroke-width='2'/><path d='M242 110h20v30h-20zM270 110h10v54' fill='none' stroke='#f1f5f3' stroke-width='2'/>"
        : "<path d='M206 126h84M218 126v38M278 126v38' stroke='#f1f5f3' stroke-width='2'/><path d='M228 112a18 14 0 0 0 36 0z' fill='#f2a900'/>") +
      (s[5] === 2 ? "" : "<path d='M296 28h-34v48h34M279 28v48M262 52h34' fill='none' stroke='#ffd36b' stroke-width='2'/><path d='M260 82l-8 18M272 82l-4 20' stroke='#ffd36b' stroke-width='2' stroke-dasharray='3 4'/>") +
      "<g transform='rotate(" + a + " " + cx + " " + cy + ")'><rect x='" + (cx - 4) + "' y='" + (cy - 17) + "' width='7' height='34' rx='2' fill='#fff'/></g>" +
      "<circle cx='" + hx + "' cy='" + (cy - 12) + "' r='11' fill='none' stroke='#f1f5f3' stroke-width='2'/><path d='M" + hx + " " + (cy - 1) + "V" + Math.max(cy + 40, 118) + "L" + (hx - 9) + " 164M" + hx + " " + Math.max(cy + 40, 118) + "L" + (hx + 9) + " 164M" + hx + " " + (cy + 14) + "L" + (cx - 3) + " " + (cy + 8) + "' fill='none' stroke='#f1f5f3' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>";
  }
  function brief() {
    var s = shot(); head(); state = "brief"; $("review").hidden = true; $("brief").hidden = false; $("deck").hidden = true; frame(false);
    $("bt").textContent = L(s[0]); $("bh").textContent = L(s[1]); $("stance").innerHTML = stance(s); $("ready").focus({ preventScroll: true });
  }
  function roll() { state = "live"; prev = null; $("brief").hidden = true; $("review").hidden = true; $("deck").hidden = false; video.play().catch(function () {}); head(); frame(false); say(["Line it up.", "Cadrez."]); }
  function frame(ok) {
    var w = innerWidth, h = innerHeight, s = shot()[4], u = Math.min(w, h * .52), gw = u * s[1], gh = u * s[2], x = (w - gw) / 2, y = Math.max(96, (h - 190 - gh) / 2 + 20), p;
    if (s[0] === "e") p = "M" + x + " " + (y + gh / 2) + "a" + gw / 2 + " " + gh / 2 + " 0 1 0 " + gw + " 0a" + gw / 2 + " " + gh / 2 + " 0 1 0 " + -gw + " 0z";
    else { var r = 22; p = "M" + (x + r) + " " + y + "h" + (gw - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " " + r + "v" + (gh - 2 * r) + "a" + r + " " + r + " 0 0 1 " + -r + " " + r + "h" + -(gw - 2 * r) + "a" + r + " " + r + " 0 0 1 " + -r + " " + -r + "v" + -(gh - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " " + -r + "z"; }
    var g = $("guide"); g.setAttribute("viewBox", "0 0 " + w + " " + h); g.setAttribute("class", ok ? "ok" : "");
    g.innerHTML = "<path fill-rule='evenodd' class='dim' d='M0 0H" + w + "V" + h + "H0z" + p + "'/><path class='edge' d='" + p + "'/>";
  }
  function say(p) { var t = L(p), e = $("say"); if (e.textContent !== t) e.textContent = t; }
  function look() {
    if (state !== "live" || !video.videoWidth) return;
    var vw = video.videoWidth, vh = video.videoHeight, k = Math.min(vw / 3, vh / 4);
    px.drawImage(video, (vw - 3 * k) / 2, (vh - 4 * k) / 2, 3 * k, 4 * k, 0, 0, 48, 64);
    var d = px.getImageData(0, 0, 48, 64).data, g = new Float32Array(3072), mid = 0, mn = 0, edge = 0, en = 0, hot = 0, diff = 0, i, x, y;
    for (i = 0; i < 3072; i++) {
      g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; x = i % 48; y = i / 48 | 0;
      if (x > 11 && x < 36 && y > 15 && y < 48) { mid += g[i]; mn++; if (g[i] > 250) hot++; } else { edge += g[i]; en++; }
      if (prev) diff += Math.abs(g[i] - prev[i]);
    }
    mid /= mn; edge /= en; diff = prev ? diff / 3072 : 99; prev = g;
    var s = shot(), light = true, angle = true, still = diff < 7, msg = null;
    // phones brighten a dim room by themselves, so a dim middle in a dim frame counts as too dark
    if (mid < 42 || (mid < 66 && (mid * mn + edge * en) / 3072 < 100)) { light = false; msg = ["More light. Move closer to a window.", "Plus de lumière. Approchez d'une fenêtre."]; }
    else if (edge - mid > 70) { light = false; msg = ["The light is behind it. Walk around.", "La lumière est derrière. Faites le tour."]; }
    else if (hot / mn > .3) { light = false; msg = ["Too bright. Turn away from the light.", "Trop de lumière. Tournez-vous un peu."]; }
    if (tilt && s[2] != null) {
      var off = tilt.down - s[2];
      if (Math.abs(off) > s[3]) { angle = false; msg = msg || (off < 0 ? ["Tilt the phone down a little.", "Inclinez le téléphone vers le bas."] : ["Tilt the phone up a little.", "Relevez un peu le téléphone."]); }
      else if (s[2] < 30 && Math.abs(tilt.roll) > 6) { angle = false; msg = msg || ["Straighten the phone.", "Redressez le téléphone."]; }
    }
    if (!still) msg = msg || ["Hold still.", "Ne bougez plus."];
    var ok = light && angle && still;
    [["mL", light], ["mA", angle], ["mS", still]].forEach(function (m) { $(m[0]).className = m[1] ? "on" : ""; });
    $("mA").hidden = !tilt || s[2] == null;
    if (cam.classList.contains("clear") !== ok) { cam.classList.toggle("clear", ok); frame(ok); if (ok && navigator.vibrate) navigator.vibrate(15); }
    say(ok ? [(cur + 1 ? "S" + (cur + 1) : "") + " clear. Shoot.", "P" + (cur + 1) + " validé. Déclenchez."] : msg);
    look.last = { light: light, still: still, msg: msg };
  }
  function toJpeg(src, w, h) {
    var m = Math.min(1, 3000 / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * m); c.height = Math.round(h * m);
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
    return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error("encode")); }, "image/jpeg", .92); });
  }
  // How crisp the middle of the frame is, 0 to 1, whatever the subject's colours
  var sc = document.createElement("canvas"), sx = sc.getContext("2d", { willReadFrequently: true });
  function crisp(src, w, h) {
    var W = 252, H = Math.round(W * (h * .56) / (w * .7)), i, x, y, v; sc.width = W; sc.height = H;
    sx.drawImage(src, w * .15, h * .22, w * .7, h * .56, 0, 0, W, H);
    var d = sx.getImageData(0, 0, W, H).data, n = W * H, g = new Float32Array(n), b = new Float32Array(n), all = new Uint32Array(256), ed = new Uint32Array(256), tot = 0;
    for (i = 0; i < n; i++) { g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; all[g[i] | 0]++; }
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) { i = y * W + x; b[i] = (g[i - W - 1] + g[i - W] + g[i - W + 1] + g[i - 1] + g[i] + g[i + 1] + g[i + W - 1] + g[i + W] + g[i + W + 1]) / 9; }
    for (y = 2; y < H - 2; y++) for (x = 2; x < W - 2; x++) { i = y * W + x; v = Math.max(Math.abs(b[i + 1] - b[i - 1]), Math.abs(b[i + W] - b[i - W])); ed[Math.min(255, v | 0)]++; tot++; }
    var q = function (a, t, f) { for (var k = 0, c = 0; k < 256; k++) { c += a[k]; if (c >= t * f) return k; } return 255; };
    var range = q(all, n, .99) - q(all, n, .01);
    return range < 40 ? 1 : q(ed, tot, .995) / range; // a plain wall cannot be judged
  }
  // Four frames in a third of a second, keep the sharpest
  function burst() {
    var w = video.videoWidth, h = video.videoHeight, best = null, top = -1, n = 0;
    return new Promise(function (ok) {
      (function one() {
        var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(video, 0, 0);
        var v = crisp(c, w, h); if (v > top) { top = v; best = c; }
        if (++n < 4) setTimeout(one, 90); else ok({ c: best, crisp: top });
      })();
    });
  }
  var taken = null;
  function snap() {
    if (state !== "live" || !video.videoWidth) return; state = "busy";
    var q = look.last || {}; cam.classList.add("flash"); setTimeout(function () { cam.classList.remove("flash"); }, 180); if (navigator.vibrate) navigator.vibrate(30);
    var soft = false;
    burst().then(function (f) { soft = f.crisp < .34; return toJpeg(f.c, f.c.width, f.c.height); }).then(function (b) {
      if (state !== "busy" || !stream) return;
      taken = b; if (snap.url) URL.revokeObjectURL(snap.url); $("still").src = snap.url = URL.createObjectURL(b);
      state = "review"; $("deck").hidden = true; $("review").hidden = false;
      $("verdict").textContent = q.light === false ? L(["A little more light would help.", "Un peu plus de lumière aiderait."]) : q.still === false ? L(["You moved. One more take?", "Ça a bougé. Une autre prise?"]) : soft ? L(["A little soft. One more take?", "Un peu flou. Une autre prise?"]) : L(["S" + (cur + 1) + " clear.", "P" + (cur + 1) + " validé."]);
      var bad = q.light === false || q.still === false || soft; // point to the better button
      $("again").classList.toggle("line", !bad); $("keep").classList.toggle("line", bad);
      $(bad ? "again" : "keep").focus({ preventScroll: true });
    }).catch(function () { roll(); });
  }
  function advance() { if (single) { single = false; return wrapUp(); } var n = cur + 1; while (n < 5 && photos[n]) n++; if (n > 4) return wrapUp(); cur = n; brief(); }
  function wrapUp() { stop(); sheet(); $("shots").scrollIntoView(); }
  // One card per shot: an example for this trade, what to show, how to stand, and a place for their photo
  var cardUrls = [];
  function cards() {
    cardUrls.forEach(URL.revokeObjectURL); cardUrls = [];
    $("cards").innerHTML = SHOTS[kind].map(function (s, i) {
      var p = photos[i], u = "assets/ex-" + kind + "-" + (i + 1) + ".jpg"; if (p) cardUrls.push(u = URL.createObjectURL(p));
      return "<li class='" + (p ? "mine" : "") + "'><div class='im'><img src='" + u + "' alt='' width='600' height='800'" + (i > 1 && !p ? " loading='lazy'" : "") + "><span>" + (p ? L(["Your photo", "Votre photo"]) : L(["Example", "Exemple"])) + "</span></div><div><b>" + (fr() ? "P" : "S") + (i + 1) + "&ensp;" + L(NAMES[i]) + "</b><h3>" + L(s[0]) + "</h3><p>" + L(s[1]).replace("the circle", "the frame").replace("le cercle", "le cadre") + "</p><label class='add'>" + (p ? L(["Change it", "La changer"]) : L(["Add my photo", "Ajouter ma photo"])) + "<input class='pickfile' type='file' accept='image/*' data-slot='" + i + "'></label></div></li>";
    }).join("");
  }
  $("cards").addEventListener("change", function (e) {
    var i = e.target, f = i.files && i.files[0]; if (!f) return;
    read(f).then(function (b) { photos[+i.dataset.slot] = b; $("err").textContent = ""; sheet(); }, function () { $("err").textContent = L(["That photo could not be read. Try JPG.", "Cette photo n'a pas pu être lue. Essayez en JPG."]); $("err").scrollIntoView({ block: "center" }); });
  });
  var urls = [];
  function sheet() { sid = null;
    urls.forEach(URL.revokeObjectURL); urls = [];
    var url = function (b) { var u = URL.createObjectURL(b); urls.push(u); return u; };
    $("sheet").innerHTML = extra.map(function (b, i) { return "<button type='button' data-x='" + i + "'><img alt='' src='" + url(b) + "'><span>" + L(["Remove", "Retirer"]) + "</span></button>"; }).join("");
    cards();
  }
  $("sheet").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    extra.splice(+b.dataset.x, 1); sheet();
  });
  function read(f) { return new Promise(function (ok, no) { var im = new Image(), u = URL.createObjectURL(f); im.onload = function () { toJpeg(im, im.naturalWidth, im.naturalHeight).then(ok, no); URL.revokeObjectURL(u); }; im.onerror = no; im.src = u; }); }
  function files(list) {
    var a = [].slice.call(list).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name); }).slice(0, 12 - extra.length - photos.filter(Boolean).length), bad = 0;
    return a.reduce(function (p, f) { return p.then(function () {
      return read(f).then(function (b) { var e = photos.indexOf(null); if (e > -1) photos[e] = b; else extra.push(b); }, function () { bad++; }); }); }, Promise.resolve()).then(function () {
          if (extra.length || photos.some(Boolean)) wrapUp(); $("camerr").hidden = true;
          $("err").textContent = bad ? L(["Some photos could not be read. Try JPG.", "Certaines photos n'ont pas pu être lues. Essayez en JPG."]) : ""; });
  }
  document.querySelectorAll(".pickfile").forEach(function (i) { i.addEventListener("change", function () { files(i.files); i.value = ""; }); });
  $("go") .addEventListener("click", function () { cur = 0; while (cur < 4 && photos[cur]) cur++; single = false; start(); });
  $("ready").addEventListener("click", roll); $("shutter").addEventListener("click", snap); $("again").addEventListener("click", roll);
  $("keep").addEventListener("click", function () { photos[cur] = taken; sid = null; advance(); });
  document.querySelectorAll(".skipshot").forEach(function (b) { b.addEventListener("click", advance); });
  $("close").addEventListener("click", function () { if (photos.some(Boolean)) wrapUp(); else stop(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !cam.hidden) $("close").click(); });
  addEventListener("resize", function () { if (!cam.hidden) frame(cam.classList.contains("clear")); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && stream) video.play().catch(function () {}); });
  document.querySelectorAll("[data-mood]").forEach(function (b) { b.addEventListener("click", function () { mood = b.dataset.mood; document.querySelectorAll("[data-mood]").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); }); }); });
  document.querySelectorAll(".lang button").forEach(function (b) { b.addEventListener("click", function () { setTimeout(function () { sheet(); mark(); }, 0); }); });

  // They would rather have us come over
  var visit = false;
  function mark() { $("visit").setAttribute("aria-pressed", String(visit)); $("visit").textContent = visit ? L(["Visit added. Remove it", "Visite ajoutée. La retirer"]) : L(["Book a photo visit", "Réserver une visite photo"]); $("whenbox").hidden = !visit; }
  $("visit").addEventListener("click", function () { visit = !visit; sid = null; mark(); if (visit) { $("wrapup").scrollIntoView(); } });
  // Remember who they are, on this device only, for when they come back with photos
  var F = $("details"), KEEP = ["business", "link", "email"];
  try { var me = JSON.parse(localStorage.getItem("luciole-me") || "{}"); KEEP.forEach(function (k) { if (me[k]) F[k].value = me[k]; }); } catch (e) {}
  cards();

  function uuid() { if (crypto.randomUUID) return crypto.randomUUID(); var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; var h = [].map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); return h.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5"); }
  function post(path, type, body, more) { return fetch(API + path, { method: "POST", headers: Object.assign({ apikey: KEY, "Content-Type": type }, more || {}), body: body }).then(function (r) { if (!r.ok && r.status !== 409) return r.text().then(function (t) { if (!/Duplicate|already exists/i.test(t)) throw new Error(r.status); }); }); }
  $("details").addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target; if (f.website2.value) return;
    var list = []; photos.forEach(function (b, i) { if (b) list.push([b, ("0" + (i + 1)).slice(-2) + "-" + ["hero", "macro", "action", "establishing", "signature"][i] + ".jpg"]); });
    extra.forEach(function (b, i) { list.push([b, ("0" + (i + 6)).slice(-2) + "-upload.jpg"]); });
    if (!sid) { sid = uuid(); sentFiles = {}; }
    var id = sid, n = 0, btn = $("send"), label = btn.innerHTML; btn.disabled = true; $("err").textContent = "";
    list.reduce(function (p, x) { return p.then(function () { n++; btn.textContent = L(["Sending ", "Envoi "]) + n + "/" + list.length; if (!sentFiles[x[1]]) return post("/storage/v1/object/shoots/" + id + "/" + x[1], "image/jpeg", x[0]).then(function () { sentFiles[x[1]] = 1; }); }); }, Promise.resolve())
      .then(function () { return post("/rest/v1/shoots", "application/json", JSON.stringify({ id: id, business: f.business.value.trim(), link: f.link.value.trim() || null, email: f.email.value.trim(), mood: mood || null, kind: kind, visit: visit, visit_when: visit && f.when.value.trim() || null, package: pkg, lang: fr() ? "fr" : "en", photos: list.map(function (x) { return x[1]; }), consent: f.consent.checked }), { Prefer: "return=minimal" }); })
      .then(function () { try { localStorage.setItem("luciole-me", JSON.stringify({ business: f.business.value, link: f.link.value, email: f.email.value })); } catch (e) {}
        $("later").hidden = list.length > 0 || visit; if (pkg) { $("paylink").hidden = false; $("paylink").href = "pay.html" + location.hash; }
        ["gate", "shots", "wrapup"].forEach(function (i) { $(i).hidden = true; }); document.querySelector("section.light").hidden = true; $("done").hidden = false; $("done").scrollIntoView(); $("dt").focus({ preventScroll: true }); })
      .catch(function () { fails++; btn.disabled = false; btn.innerHTML = label; $("err").textContent = L(["Not sent. Check your connection and try again.", "Non envoyé. Vérifiez votre connexion et réessayez."]);
        if (fails > 1) { var a = document.createElement("a"); a.href = FALLBACK[fr() ? "fr" : "en"] + (pkg ? "?package=" + encodeURIComponent(pkg) : ""); a.textContent = " " + L(["Use our other form", "Utiliser notre autre formulaire"]); $("err").appendChild(a); } });
  });
})();
