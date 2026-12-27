// Luciole Studio homepage: Ottawa slideshow, gentle reveals, chapter path, calm header, request form.
(function () {
  var root = document.documentElement, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, IO = "IntersectionObserver" in window;
  var fr = function () { return root.getAttribute("data-lang") === "fr"; };
  function L(a) { return fr() ? a[1] : a[0]; }

  // Options in a <select> cannot hold two languages, so swap their text
  function opts() { document.querySelectorAll("option[data-en]").forEach(function (o) { o.textContent = o.getAttribute(fr() ? "data-fr" : "data-en"); }); }
  opts(); document.querySelectorAll(".lang button").forEach(function (b) { b.addEventListener("click", function () { setTimeout(opts, 0); }); });

  // Ottawa, one street after another. Each picture only ever drifts forward, and fades into the next.
  var slides = [].slice.call(document.querySelectorAll(".slide")), place = document.querySelector(".place span"), placeBox = document.querySelector(".place"), si = 0;
  function show(n) {
    var prev = slides[si]; si = (n + slides.length) % slides.length; var next = slides[si];
    var img = next.querySelector("img"); if (img.loading === "lazy") img.loading = "eager";
    next.classList.remove("off"); void next.offsetWidth; next.classList.add("on");
    if (prev !== next) { prev.classList.remove("on"); prev.classList.add("off"); setTimeout(function () { prev.classList.remove("off"); }, 2400); }
    if (placeBox) { placeBox.classList.add("fade"); setTimeout(function () { place.textContent = next.dataset.place; placeBox.classList.remove("fade"); }, 700); }
  }
  if (slides.length > 1 && !reduce) {
    var timer = setInterval(function () { if (!document.hidden && scrollY < innerHeight) show(si + 1); }, 6500);
    // warm the next picture early so a slow phone never shows a blank
    slides.slice(1, 3).forEach(function (s) { var i = s.querySelector("img"); i.loading = "eager"; });
  }

  // Reveal, only once motion is allowed and the element is still below the fold
  if (IO && !reduce) {
    root.classList.add("mo");
    var els = document.querySelectorAll(".ch .wrap > *, .ch .media, .plan3, .steps3 li, .prom li, .nums > div");
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    els.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight) return; el.classList.add("rv"); io.observe(el); });
    // a jump to an anchor shows the whole chapter at once
    addEventListener("hashchange", function () { var t = document.querySelector(location.hash); if (t) t.querySelectorAll(".rv").forEach(function (el) { el.classList.add("in"); }); });
  }

  // Background clips: load near the screen, play while visible
  if (IO && !reduce) {
    var vio = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target;
      if (e.isIntersecting) { if (!v.getAttribute("src")) v.src = v.dataset.src; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }, { rootMargin: "200px 0px" });
    document.querySelectorAll("video[data-src]").forEach(function (v) { vio.observe(v); });
  }

  // Sample ad
  var d = document.getElementById("dlg"), play = document.getElementById("play");
  if (d && play) { var s = d.querySelector("video");
    play.onclick = function () { d.showModal(); s.currentTime = 0; var q = s.play(); if (q && q.catch) q.catch(function () {}); };
    var dx = document.getElementById("dx"); if (dx) dx.onclick = function () { d.close(); };
    d.addEventListener("close", function () { s.pause(); }); d.addEventListener("click", function (e) { if (e.target === d) d.close(); }); }

  // Header: out of the way while reading down, back as soon as you scroll up
  var top = document.querySelector(".top"), menu = document.getElementById("mobile-nav"), mb = document.querySelector(".menu-btn");
  var lastY = scrollY;
  if (menu) menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { menu.classList.remove("open"); mb && mb.setAttribute("aria-expanded", "false"); }); });

  // Chapter path
  var path = document.querySelector(".path"), now = path && path.querySelector(".path-now"), links = {}, current = null, KEY = "luciole-walk3", seen = [];
  try { seen = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) {}
  if (path) path.querySelectorAll("a[data-ch]").forEach(function (a) { links[a.dataset.ch] = a; a.addEventListener("click", function (e) { if (a.getAttribute("aria-disabled")) e.preventDefault(); }); });
  function open(id, fresh) { var a = links[id]; if (!a || !a.getAttribute("aria-disabled")) return; a.removeAttribute("aria-disabled"); a.removeAttribute("tabindex");
    var li = a.parentNode; li.classList.add("lit"); if (fresh) { li.classList.add("new"); setTimeout(function () { li.classList.remove("new"); }, 1500); }
    if (seen.indexOf(id) < 0) { seen.push(id); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {} } }
  seen.forEach(function (id) { open(id, false); });
  function label() { if (!now || !current) return; var c = document.getElementById(current); now.textContent = c.getAttribute(fr() ? "data-fr" : "data-en"); }
  var chs = document.querySelectorAll("section.ch");
  if (IO && path) { var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; var id = e.target.id; open(id, true); current = id;
      Object.keys(links).forEach(function (k) { var on = k === id; links[k].parentNode.classList.toggle("here", on); if (on) links[k].setAttribute("aria-current", "step"); else links[k].removeAttribute("aria-current"); }); label(); }); }, { rootMargin: "-45% 0px -50% 0px" });
    chs.forEach(function (c) { cio.observe(c); }); }
  document.querySelectorAll(".lang button").forEach(function (b) { b.addEventListener("click", function () { setTimeout(label, 0); }); });

  var endSec = document.getElementById("begin"), ticking = false;
  function onScroll() { ticking = false; var y = scrollY;
    if (top) { var menuOpen = menu && menu.classList.contains("open"); top.classList.toggle("solid", y > 40); top.classList.toggle("hide", !menuOpen && y > 160 && y > lastY + 4); if (y < lastY - 4 || y < 160) top.classList.remove("hide"); }
    lastY = y;
    if (path) { path.classList.toggle("on", y > innerHeight * 0.6); if (endSec) path.classList.toggle("near-end", endSec.getBoundingClientRect().top < innerHeight * 0.9); } }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true }); onScroll();

  // Request form: same studio inbox as before, no photos needed
  var API = "https://qckmsqyuttipuovmtwxy.supabase.co", KEYS = "sb_publishable_QEFxqv7Ui0KV54iJTTxeqg_wXFlsWcF";
  var F = document.getElementById("cform"); if (!F) return;
  var pick = function (name) { if (F.package) F.package.value = name; };
  document.querySelectorAll(".choose[data-pkg]").forEach(function (a) { a.addEventListener("click", function () { pick(a.dataset.pkg); }); });
  var hashPkg = { "#fireside": "Fireside", "#spark": "Spark", "#glow": "Glow", "#grand-moment": "Grand Moment" }[location.hash]; if (hashPkg) pick(hashPkg);
  var when = F.querySelector(".when"); F.visit.addEventListener("change", function () { when.hidden = !F.visit.checked; });
  try { var me = JSON.parse(localStorage.getItem("luciole-me") || "{}"); ["business", "link", "email"].forEach(function (k) { if (me[k]) F[k].value = me[k]; }); } catch (e) {}
  function uuid() { if (crypto.randomUUID) return crypto.randomUUID(); var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; var h = [].map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); return h.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5"); }
  var err = F.querySelector(".err"), btn = document.getElementById("csend"), fails = 0;
  F.addEventListener("submit", function (e) { e.preventDefault(); if (F.website2.value) return; err.textContent = "";
    if (!F.business.value.trim() || !/^\S+@\S+\.\S+$/.test(F.email.value.trim())) { err.textContent = L(["Please add your business name and an email.", "Ajoutez le nom de l'entreprise et un courriel."]); return; }
    if (!F.consent.checked) { err.textContent = L(["Please tick the box about your photos and AI.", "Cochez la case au sujet des photos et de l'IA."]); return; }
    var label = btn.innerHTML; btn.disabled = true; btn.textContent = L(["Sending…", "Envoi…"]);
    var body = { id: uuid(), business: F.business.value.trim(), link: F.link.value.trim() || null, email: F.email.value.trim(), mood: null, kind: F.kind.value, visit: F.visit.checked,
      visit_when: F.visit.checked && F.when.value.trim() || null, package: F.package.value || null, lang: fr() ? "fr" : "en", photos: [], consent: true };
    fetch(API + "/rest/v1/shoots", { method: "POST", headers: { apikey: KEYS, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); try { localStorage.setItem("luciole-me", JSON.stringify({ business: F.business.value, link: F.link.value, email: F.email.value })); } catch (x) {}
        F.hidden = true; var t = document.querySelector(".thanks"); t.hidden = false; t.focus(); })
      .catch(function () { fails++; btn.disabled = false; btn.innerHTML = label;
        err.innerHTML = L(["Not sent. Check your connection and try again.", "Non envoyé. Vérifiez votre connexion et réessayez."]) + (fails > 1 ? ' <a href="mailto:mn.belkessam@yahoo.com">' + L(["Or email us.", "Ou écrivez-nous."]) + "</a>" : ""); });
  });
})();
