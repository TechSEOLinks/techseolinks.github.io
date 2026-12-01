(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function getSetting(path) {
    return path.split(".").reduce(function (obj, key) {
      return obj && obj[key] !== undefined ? obj[key] : undefined;
    }, cfg);
  }

  function show(el) {
    el.hidden = false;
    var li = el.closest("li");
    if (li) li.hidden = false;
  }

  /* ------------------------------------------------------------------
     1. Apply settings from config.js
     ------------------------------------------------------------------ */
  $$("[data-config]").forEach(function (el) {
    var value = getSetting(el.getAttribute("data-config"));
    if (value) el.textContent = value;
  });

  if (cfg.brandName && cfg.brandName !== "YourBrand") {
    document.title = document.title.replace(/YourBrand/g, cfg.brandName);
    $$('meta[content*="YourBrand"]').forEach(function (m) {
      m.setAttribute("content", m.getAttribute("content").replace(/YourBrand/g, cfg.brandName));
    });
  }

  if (cfg.email) {
    $$("[data-email-link]").forEach(function (a) { a.href = "mailto:" + cfg.email; });
    $$("[data-email-text]").forEach(function (el) { el.textContent = cfg.email; });
  }

  var whatsapp = String(cfg.whatsapp || "").replace(/\D/g, "");
  if (whatsapp) {
    $$("[data-whatsapp]").forEach(function (a) {
      a.href = "https://wa.me/" + whatsapp;
      show(a);
    });
  }

  $$("[data-social]").forEach(function (a) {
    var url = cfg.social && cfg.social[a.getAttribute("data-social")];
    if (url) { a.href = url; show(a); }
  });

  var companyParts = [cfg.companyName, cfg.companyRegNo, cfg.companyAddress].filter(Boolean);
  var companyLine = $("[data-company-line]");
  if (companyLine && companyParts.length) {
    companyLine.textContent = companyParts.join(" · ");
    companyLine.hidden = false;
  }

  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ------------------------------------------------------------------
     2. Header: shadow on scroll, mobile menu, current section
     ------------------------------------------------------------------ */
  var header = $("[data-header]");
  var toggle = $("[data-nav-toggle]");

  function onScroll() {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function setMenu(open) {
    header.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    $(".sr-only", toggle).textContent = open ? "Close menu" : "Open menu";
  }
  toggle.addEventListener("click", function () {
    setMenu(!header.classList.contains("nav-open"));
  });
  $$("#site-nav a").forEach(function (a) {
    a.addEventListener("click", function () { setMenu(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header.classList.contains("nav-open")) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia("(min-width: 981px)").addEventListener("change", function (e) {
    if (e.matches) setMenu(false);
  });

  // Highlight the menu link for the section currently in view.
  // (#contact is tracked too, so no link stays highlighted there.)
  var navLinks = $$("[data-nav]");
  var tracked = navLinks
    .map(function (a) { return a.getAttribute("href").slice(1); })
    .concat("contact")
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  var navTicking = false;
  function updateCurrentNav() {
    navTicking = false;
    var line = window.scrollY + window.innerHeight * 0.4;
    var current = tracked[0];
    tracked.forEach(function (s) {
      if (s.offsetTop <= line && s.offsetTop >= current.offsetTop) current = s;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = document.getElementById("contact") || current;
    }
    navLinks.forEach(function (a) {
      a.classList.toggle("is-current", a.getAttribute("href") === "#" + current.id);
    });
  }
  updateCurrentNav();
  window.addEventListener("scroll", function () {
    if (!navTicking) { navTicking = true; requestAnimationFrame(updateCurrentNav); }
  }, { passive: true });
  window.addEventListener("resize", updateCurrentNav);

  /* ------------------------------------------------------------------
     3. Scale the decorative mock-ups to fit their box
     ------------------------------------------------------------------ */
  $$("[data-stage]").forEach(function (stage) {
    var designWidth = parseFloat(getComputedStyle(stage).getPropertyValue("--w")) || stage.offsetWidth;
    function fit() {
      stage.style.setProperty("--s", Math.min(1, stage.clientWidth / designWidth));
    }
    fit();
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(stage);
    else window.addEventListener("resize", fit);
  });

  /* ------------------------------------------------------------------
     4. Reveal sections as they scroll into view
     ------------------------------------------------------------------ */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = el.parentElement ? $$(":scope > .reveal", el.parentElement) : [];
        var index = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = Math.min(index, 4) * 80 + "ms";
        el.classList.add("is-visible");
        revealObserver.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ------------------------------------------------------------------
     5. Niche tabs in the mock-up cycle through niches
     ------------------------------------------------------------------ */
  var tabs = $$("[data-niche-tabs] span");
  var nicheLabel = $("[data-niche-label]");
  if (tabs.length && !reduceMotion) {
    var tabIndex = 0;
    setInterval(function () {
      tabs[tabIndex].classList.remove("is-active");
      tabIndex = (tabIndex + 1) % tabs.length;
      tabs[tabIndex].classList.add("is-active");
      if (nicheLabel) nicheLabel.textContent = tabs[tabIndex].textContent;
    }, 2400);
  }

  /* ------------------------------------------------------------------
     6. Services stack: hovered / focused card becomes active
     ------------------------------------------------------------------ */
  var svcItems = $$("[data-svc-stack] .svc-item");
  svcItems.forEach(function (item) {
    function activate() {
      svcItems.forEach(function (i) { i.classList.toggle("is-active", i === item); });
    }
    item.addEventListener("mouseenter", activate);
    item.addEventListener("focus", activate);
  });

  /* ------------------------------------------------------------------
     7. Contact form (opens the visitor's email app, pre-filled)
     ------------------------------------------------------------------ */
  var form = $("[data-contact-form]");
  var status = $("[data-form-status]");
  var serviceSelect = $("[data-service-select]");

  $$("[data-order]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      serviceSelect.value = btn.getAttribute("data-order");
    });
  });

  function setStatus(text, type) {
    status.textContent = text;
    status.classList.remove("is-success", "is-error");
    if (type) status.classList.add("is-" + type);
  }

  if (form) {
    $$("input, textarea", form).forEach(function (field) {
      field.addEventListener("input", function () { field.classList.remove("is-invalid"); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var invalid = $$("[required]", form).filter(function (f) { return !f.checkValidity(); });
      $$("[required]", form).forEach(function (f) { f.classList.toggle("is-invalid", invalid.indexOf(f) !== -1); });
      if (invalid.length) {
        setStatus("Please fill in your name, a valid email and a message.", "error");
        invalid[0].focus();
        return;
      }

      var data = new FormData(form);
      var name = String(data.get("name")).trim();
      var service = String(data.get("service"));
      var website = String(data.get("website") || "").trim();

      var lines = [
        "Name: " + name,
        "Email: " + String(data.get("email")).trim(),
        website ? "Website: " + website : null,
        "Service: " + service,
        "",
        String(data.get("message")).trim()
      ].filter(function (l) { return l !== null; });

      var subject = service + " enquiry from " + name;
      var to = cfg.email || "";
      window.location.href = "mailto:" + to +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(lines.join("\n"));

      setStatus("Your email app should now open with your message ready. Just press send.", "success");
    });
  }

  /* Footer "site list" request pre-fills the contact form */
  var siteListForm = $("[data-sitelist-form]");
  if (siteListForm && form) {
    siteListForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var emailInput = $("input[type=email]", siteListForm);
      if (!emailInput.checkValidity()) { emailInput.reportValidity(); return; }

      form.elements.email.value = emailInput.value;
      serviceSelect.value = "Full site list";
      if (!form.elements.message.value) {
        form.elements.message.value = "Hi, please send me your full list of tech websites with their metrics and prices.";
      }
      form.elements.email.classList.remove("is-invalid");
      form.elements.message.classList.remove("is-invalid");
      document.getElementById("contact").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      setTimeout(function () { form.elements.name.focus({ preventScroll: true }); }, reduceMotion ? 0 : 600);
      setStatus("Add your name, then press Send Message.", null);
    });
  }
})();
