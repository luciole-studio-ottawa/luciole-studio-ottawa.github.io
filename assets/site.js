// Luciole Studio: language switch, menu, contact details, copy buttons, reveal, fireflies.
(function () {
  // ---- Edit these lines with your real details ----
  var CONTACT = {
    email: "mn.belkessam@yahoo.com",
    phone: "+1 613-301-1271",
    // The intake form the pipeline reads. English and French are separate
    // Tally forms asking the same questions, because Tally only translates
    // its own system text and never question titles. A visitor is sent to
    // the one matching the language they are reading.
    // Keep in step with config.yaml:
    //   en -> tally.demo_form_id     fr -> tally.fr_demo_form_id
    // Point either at another form and requests arrive that the
    // pipeline cannot process.
    formUrl: {
      en: "https://tally.so/r/Qo0jy7",         // Let's make your ad
      fr: "https://tally.so/r/9Nlx5Q"          // Creons votre pub
    },
    gardenUrl: "https://tally.so/r/xVYgD5",    // The Night Garden booking
    vipUrl: "https://tally.so/r/EqWAl4"        // VIP Club founding members
  };
  // --------------------------------------------------

  var root = document.documentElement;
  root.classList.add("js");

  function setLang(lang) {
    lang = lang === "fr" ? "fr" : "en";
    root.setAttribute("data-lang", lang);
    root.lang = lang === "fr" ? "fr-CA" : "en-CA";
    var t = root.getAttribute("data-title-" + lang);
    if (t) document.title = t;
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    try { localStorage.setItem("luciole-lang", lang); } catch (e) {}
    // Function declaration, so it is hoisted and safe to call from the
    // setLang() that runs before applyFormLinks appears below.
    applyFormLinks();
  }
  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });
  setLang(root.getAttribute("data-lang"));

  // Mobile menu
  var mb = document.querySelector(".menu-btn"), mn = document.getElementById("mobile-nav");
  if (mb && mn) mb.addEventListener("click", function () {
    var open = mn.classList.toggle("open");
    mb.setAttribute("aria-expanded", String(open));
  });

  // Form links: any element with data-form gets the Tally URL, with the
  // package if given.
  //
  // This runs again on every language change, not just at load. The intake
  // form is a different Tally form per language and these hrefs are written
  // here rather than in the HTML, so a visitor who lands in English and then
  // switches to French would otherwise still be sent to the English form.
  // The Night Garden and VIP Club forms are still bilingual, so they have one
  // URL each whatever the language.
  function chosenPackage() {
    return { "#spark": "Spark", "#glow": "Glow", "#grand-moment": "Grand Moment" }[location.hash] || root.getAttribute("data-package") || "";
  }
  if (chosenPackage()) {
    root.setAttribute("data-package", chosenPackage()); // kept when "#start" replaces it
    var chip = document.getElementById("chip");
    if (chip) { chip.textContent = "✦ " + chosenPackage(); chip.hidden = false; }
  }
  function applyFormLinks() {
    var lang = root.getAttribute("data-lang") === "fr" ? "fr" : "en";
    document.querySelectorAll("[data-form]").forEach(function (a) {
      var p = a.getAttribute("data-form");
      // Photo guide: the package comes from the address, e.g. your-shoot.html#glow
      if (p === "@package") p = chosenPackage();
      var base = /^Night Garden/.test(p) ? CONTACT.gardenUrl
               : /^VIP/.test(p) ? CONTACT.vipUrl
               : CONTACT.formUrl[lang];
      a.href = base + (p ? "?package=" + encodeURIComponent(p) : "");
      a.target = "_blank"; a.rel = "noopener";
    });
  }
  applyFormLinks();

  // Contact values
  document.querySelectorAll("[data-contact]").forEach(function (el) {
    var k = el.getAttribute("data-contact"), v = CONTACT[k];
    if (!v) return;
    var a = document.createElement("a");
    a.href = k === "email" ? "mailto:" + v : "tel:" + v.replace(/[^+\d]/g, "");
    a.textContent = v;
    el.textContent = ""; el.appendChild(a);
  });
  document.querySelectorAll(".copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var v = CONTACT[btn.dataset.copy], fr = root.getAttribute("data-lang") === "fr";
      var label = btn.innerHTML;
      function done() { btn.textContent = fr ? "Copié" : "Copied"; setTimeout(function () { btn.innerHTML = label; }, 1600); }
      try { navigator.clipboard.writeText(v).then(done, function () {}); } catch (e) {}
    });
  });

  // Reveal on scroll
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add("in"); }); }

  // Fireflies in every night band
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("canvas.flies").forEach(function (canvas) {
    var ctx = canvas.getContext("2d"); if (!ctx) return;
    var w = 0, h = 0, flies = [], dpr = Math.min(window.devicePixelRatio || 1, 2), visible = true;
    function resize() {
      var r = canvas.getBoundingClientRect(); w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(44, w / 28));
      flies = Array.from({ length: count }, function () {
        return { x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .2,
          r: 1 + Math.random() * 1.8, phase: Math.random() * Math.PI * 2, speed: .006 + Math.random() * .012 };
      });
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      flies.forEach(function (f) {
        var a = reduce ? .55 : .25 + .75 * Math.max(0, Math.sin(f.phase));
        var g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 9);
        g.addColorStop(0, "rgba(255,214,102," + (.9 * a) + ")");
        g.addColorStop(.25, "rgba(242,169,0," + (.35 * a) + ")");
        g.addColorStop(1, "rgba(242,169,0,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 9, 0, Math.PI * 2); ctx.fill();
      });
    }
    function step() {
      if (visible) {
        flies.forEach(function (f) {
          f.x += f.vx; f.y += f.vy; f.phase += f.speed;
          f.vx = Math.max(-.4, Math.min(.4, f.vx + (Math.random() - .5) * .02));
          f.vy = Math.max(-.35, Math.min(.35, f.vy + (Math.random() - .5) * .02));
          if (f.x < -20) f.x = w + 20; if (f.x > w + 20) f.x = -20;
          if (f.y < -20) f.y = h + 20; if (f.y > h + 20) f.y = -20;
        });
        draw();
      }
      requestAnimationFrame(step);
    }
    resize(); window.addEventListener("resize", resize);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(canvas);
    if (reduce) draw(); else requestAnimationFrame(step);
  });
})();

// Firefly hunt: five golden fireflies hide across the site. Catch them all to unlock the VIP Club founding spot.
(function () {
  var TOTAL = 5, KEY = "luciole-fireflies";
  var fr = function () { return document.documentElement.getAttribute("data-lang") === "fr"; };
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  var caught = load();
  var toast;
  function say(html) {
    if (!toast) { toast = document.createElement("div"); toast.className = "toast"; toast.setAttribute("role", "status"); document.body.appendChild(toast); }
    toast.innerHTML = html; toast.classList.add("show");
    clearTimeout(say.t); say.t = setTimeout(function () { toast.classList.remove("show"); }, 4200);
  }
  document.querySelectorAll(".ff").forEach(function (b) {
    var id = b.getAttribute("data-ff");
    if (caught.indexOf(id) > -1) { b.remove(); return; }
    b.setAttribute("aria-label", "A hidden firefly / Une luciole cachée");
    b.addEventListener("click", function () {
      if (caught.indexOf(id) === -1) caught.push(id);
      save(caught); b.classList.add("caught");
      var n = caught.length;
      if (n >= TOTAL) say(fr() ? "Les 5 lucioles sont à vous! <a href='club.html'>Réclamez votre place →</a>" : "All 5 fireflies caught! <a href='club.html'>Claim your spot →</a>");
      else say(fr() ? "Luciole attrapée! " + n + " sur " + TOTAL + ". <a href='club.html'>Pourquoi?</a>" : "Firefly caught! " + n + " of " + TOTAL + ". <a href='club.html'>What's this?</a>");
      setTimeout(function () { b.remove(); }, 1000);
    });
  });
  // Club page progress
  var jar = document.querySelector(".jar");
  if (jar) {
    jar.querySelectorAll("span").forEach(function (s, i) { if (i < caught.length) s.classList.add("on"); });
    var c = document.querySelector(".count"); if (c) c.textContent = caught.length + " / " + TOTAL;
    document.querySelectorAll(".hints li").forEach(function (li) { if (caught.indexOf(li.dataset.ff) > -1) li.classList.add("on"); });
    if (caught.length >= TOTAL) document.body.classList.add("unlocked");
  }
})();
