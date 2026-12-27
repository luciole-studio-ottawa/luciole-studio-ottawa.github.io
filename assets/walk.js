// Luciole Studio: the walk. Sections rise as you reach them; each chapter lights up on the path once you have walked to it.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IO = "IntersectionObserver" in window;
  var fr = function () { return document.documentElement.getAttribute("data-lang") === "fr"; };

  // Reveal
  var rv = document.querySelectorAll(".walk section .wrap > *, .walk .ch-open .wrap > *, .walk .reveal");
  rv.forEach(function (el) { el.classList.add("reveal"); });
  if (IO && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  // Short clips: load near the screen, play only while visible
  var vids = document.querySelectorAll(".walk video[data-src]");
  if (IO && !reduce) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { if (!v.getAttribute("src")) v.src = v.dataset.src; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { rootMargin: "150px 0px" });
    vids.forEach(function (v) { vio.observe(v); });
  }

  // Opening reel and sample ad
  var reel = document.getElementById("reel");
  if (reel) { if (reduce) { reel.removeAttribute("autoplay"); reel.pause(); } else { var rp = reel.play(); if (rp && rp.catch) rp.catch(function () {}); } }
  var d = document.getElementById("dlg"), play = document.getElementById("play");
  if (d && play) {
    var s = d.querySelector("video");
    play.onclick = function () { d.showModal(); s.currentTime = 0; var q = s.play(); if (q && q.catch) q.catch(function () {}); };
    var dx = document.getElementById("dx"); if (dx) dx.onclick = function () { d.close(); };
    d.addEventListener("close", function () { s.pause(); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
  }

  // The path
  var path = document.querySelector(".path"); if (!path) return;
  var KEY = "luciole-walk", seen = [];
  try { seen = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) {}
  var links = {}, now = path.querySelector(".path-now");
  path.querySelectorAll("a[data-ch]").forEach(function (a) {
    links[a.dataset.ch] = a;
    a.addEventListener("click", function (e) { if (a.getAttribute("aria-disabled")) e.preventDefault(); });
  });
  function open(id, fresh) {
    var a = links[id]; if (!a || !a.getAttribute("aria-disabled")) return;
    a.removeAttribute("aria-disabled"); a.removeAttribute("tabindex");
    var li = a.parentNode; li.classList.add("lit");
    if (fresh) { li.classList.add("new"); setTimeout(function () { li.classList.remove("new"); }, 1600); }
    if (seen.indexOf(id) < 0) { seen.push(id); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {} }
  }
  seen.forEach(function (id) { open(id, false); });
  var current = null;
  function setCurrent(el) {
    if (current === el.id) return; current = el.id;
    Object.keys(links).forEach(function (k) { links[k].parentNode.classList.toggle("here", k === el.id); if (k === el.id) links[k].setAttribute("aria-current", "step"); else links[k].removeAttribute("aria-current"); });
    if (now) now.textContent = el.getAttribute(fr() ? "data-fr" : "data-en");
  }
  var chs = document.querySelectorAll(".chapter");
  if (IO) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { open(e.target.id, true); setCurrent(e.target); } });
    }, { rootMargin: "-40% 0px -55% 0px" });
    chs.forEach(function (c) { cio.observe(c); });
  } else chs.forEach(function (c) { open(c.id, false); });
  var tick = false;
  function onScroll() {
    tick = false;
    var h = document.documentElement.scrollHeight - innerHeight;
    path.style.setProperty("--walked", Math.min(1, Math.max(0, scrollY / (h || 1))).toFixed(3));
    path.classList.toggle("on", scrollY > innerHeight * 0.55);
  }
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  document.querySelectorAll(".lang button").forEach(function (b) { b.addEventListener("click", function () { var c = current && document.getElementById(current); if (c && now) now.textContent = c.getAttribute(fr() ? "data-fr" : "data-en"); }); });
})();
