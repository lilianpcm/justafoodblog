// JavaScript mínimo do site: menu no celular e vídeos de demonstração.
// Sem JavaScript o site continua funcionando (menu aberto, ilustração START → FINISH no lugar do vídeo).
(function () {
  // ----- formulário do printable grátis: envia sem sair da página e mostra o resultado -----
  var MSG = {
    ok: "Check your inbox: your printable is on its way. If it isn't there in a few minutes, look in your spam folder.",
    email: "Please enter a valid email address.",
    consent: "Please tick the box so we can email you the printable.",
    limit: "Too many requests. Please try again in an hour.",
    expired: "That download link has expired. Enter your email to get a new one.",
    send: "Sorry, something went wrong. Please try again later or write to hello@justafoodblog.com.",
    server: "Sorry, something went wrong. Please try again later or write to hello@justafoodblog.com."
  };
  function show(form, code, ok) {
    var el = form.querySelector(".freebie__msg");
    if (!el) return;
    el.textContent = MSG[code] || MSG.server;
    el.classList.toggle("is-error", !ok);
  }
  var forms = document.querySelectorAll("[data-freebie]");
  Array.prototype.forEach.call(forms, function (form) {
    form.addEventListener("submit", function (ev) {
      if (!window.fetch || !window.FormData) return;
      ev.preventDefault();
      var email = form.querySelector("input[type=email]");
      var consent = form.querySelector("input[name=consent]");
      if (!email.value || !email.checkValidity()) { show(form, "email", false); email.focus(); return; }
      if (!consent.checked) { show(form, "consent", false); consent.focus(); return; }
      var btn = form.querySelector("button");
      btn.disabled = true;
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { return r.json(); })
        .then(function (d) { show(form, d.code, d.ok); if (d.ok) { form.reset(); if (window.gtag) window.gtag("event", "generate_lead", { form: "free_printable" }); } })
        .catch(function () { show(form, "server", false); })
        .then(function () { btn.disabled = false; });
    });
  });
  var err = /[?&]error=([a-z]+)/.exec(location.search);
  if (err && forms[0]) show(forms[0], err[1], false);

  // ----- aviso de cookies (Google Analytics só grava cookie depois do "Accept") -----
  // 27/12: tags de anuncio (Google Ads, Pinterest, Microsoft/Bing). So existem se houver ID em site.json > ads; so carregam depois do Accept.
  var ADS = window.SITE_ADS || null, adsLoaded = false;
  function loadAds() {
    if (!ADS || adsLoaded) return;
    adsLoaded = true;
    function js(src) { var el = document.createElement("script"); el.async = true; el.src = src; document.head.appendChild(el); return el; }
    if (ADS.google_ads && window.gtag) { js("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ADS.google_ads)); window.gtag("config", ADS.google_ads); }
    if (ADS.pinterest_tag) {
      if (!window.pintrk) { window.pintrk = function () { window.pintrk.queue.push(Array.prototype.slice.call(arguments)); }; window.pintrk.queue = []; window.pintrk.version = "3.0"; js("https://s.pinimg.com/ct/core.js"); }
      window.pintrk("load", ADS.pinterest_tag); window.pintrk("page");
    }
    if (ADS.bing_uet) {
      window.uetq = window.uetq || [];
      window.uetq.push("consent", "default", { ad_storage: "granted" });
      js("https://bat.bing.com/bat.js").onload = function () { if (!window.UET) return; var o = { ti: ADS.bing_uet, enableAutoSpaTracking: true }; o.q = window.uetq; window.uetq = new window.UET(o); window.uetq.push("pageLoad"); };
    }
  }
  var box = document.getElementById("consent");
  if (box) {
    var saved = null;
    try { saved = localStorage.getItem("jafb-consent"); } catch (e) {}
    var savedAds = null;
    if (ADS) { try { savedAds = localStorage.getItem(ADS.key); } catch (e) {} }
    if (!saved || (ADS && !savedAds)) box.hidden = false;   // 27/12: com anuncio ligado, pergunta de novo a quem respondeu antes
    box.addEventListener("click", function (ev) {
      var choice = ev.target && ev.target.getAttribute("data-consent");
      if (!choice) return;
      try { localStorage.setItem("jafb-consent", choice); if (ADS) localStorage.setItem(ADS.key, choice); } catch (e) {}
      if (window.gtag) window.gtag("consent", "update", ADS ? { analytics_storage: choice, ad_storage: choice, ad_user_data: choice, ad_personalization: choice } : { analytics_storage: choice });
      if (ADS && choice === "granted") loadAds();
      box.hidden = true;
    });
  }
  if (ADS) { var okAds = null; try { okAds = localStorage.getItem(ADS.key); } catch (e) {} if (okAds === "granted") loadAds(); }

  // ----- clique que sai para o Etsy (27/12): evento "etsy_click" no Google Analytics e, com anuncio aceito, no Pinterest e no Bing -----
  document.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href*='etsy.com']") : null;
    if (!a) return;
    if (window.gtag) window.gtag("event", "etsy_click", { link_url: a.href, transport_type: "beacon" });
    if (adsLoaded) {
      if (window.pintrk) window.pintrk("track", "lead", { lead_type: "etsy_click" });
      if (window.uetq) window.uetq.push("event", "etsy_click", {});
    }
  });

  // ----- menu mobile -----
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // ----- vídeos de demonstração -----
  // O vídeo só é baixado quando o card aparece na tela (ou quando a pessoa aperta "Play demo").
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var demos = document.querySelectorAll("[data-demo]");
  Array.prototype.forEach.call(demos, function (demo) {
    var video = demo.querySelector("video");
    var poses = demo.querySelector(".ex-poses");
    var button = demo.querySelector("[data-demo-toggle]");
    if (!video || !button) return;
    var label = button.querySelector("span");
    var userStopped = false;
    button.hidden = false;

    var wanted = false;
    // A ilustração fica na tela até o vídeo começar de verdade (sem caixa em branco enquanto carrega).
    video.addEventListener("playing", function () {
      if (!wanted) return;
      video.hidden = false;
      poses.style.visibility = "hidden";
    });
    function play() {
      wanted = true;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      label.textContent = "Show start and finish";
      button.setAttribute("aria-pressed", "true");
    }
    function stop() {
      wanted = false;
      video.pause();
      video.hidden = true;
      poses.style.visibility = "";
      label.textContent = "Play demo";
      button.setAttribute("aria-pressed", "false");
    }
    button.addEventListener("click", function () {
      if (!wanted) {
        userStopped = false;
        play();
      } else {
        userStopped = true;
        stop();
      }
    });

    if (!reduce && "IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting && !userStopped) play();
            else if (!e.isIntersecting && wanted) video.pause();
          });
        },
        { threshold: 0.6 }
      ).observe(demo);
    }
  });
})();
