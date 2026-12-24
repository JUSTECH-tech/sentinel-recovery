/* ==========================================================================
   Sentinel Recovery — shared site behaviour
   ========================================================================== */

(function () {
  "use strict";

  var cfg = window.SENTINEL_CONFIG || {};
  document.documentElement.classList.add("js");

  /* ---------- Small helpers ---------- */
  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function text(value, fallback) {
    return value === undefined || value === null || value === "" ? (fallback || "") : value;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function mailto(address, subject, body) {
    return "mailto:" + address +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);
  }

  /* ---------- Populate contact details from config ---------- */
  function hydrateConfig() {
    $$("[data-brand]").forEach(function (el) { el.textContent = text(cfg.brand, "Sentinel Recovery"); });
    $$("[data-legal-name]").forEach(function (el) { el.textContent = text(cfg.legalName, text(cfg.brand, "Sentinel Recovery")); });
    $$("[data-email]").forEach(function (el) { el.textContent = text(cfg.email); });
    $$("[data-cases-email]").forEach(function (el) { el.textContent = text(cfg.casesEmail, text(cfg.email)); });
    $$("[data-phone]").forEach(function (el) { el.textContent = text(cfg.phone); });
    $$("[data-address]").forEach(function (el) { el.textContent = text(cfg.address); });
    $$("[data-hours]").forEach(function (el) { el.textContent = text(cfg.hours); });
    $$("[data-response-time]").forEach(function (el) { el.textContent = text(cfg.responseTime, "one business day"); });
    $$("[data-registration]").forEach(function (el) {
      if (cfg.registration) {
        el.textContent = cfg.registration;
      } else {
        var wrap = el.closest(".js-hide-empty");
        if (wrap) { wrap.hidden = true; } else { el.hidden = true; }
      }
    });

    $$("[data-email-link]").forEach(function (el) {
      el.href = "mailto:" + text(cfg.email);
      if (!el.textContent.trim()) { el.textContent = text(cfg.email); }
    });
    $$("[data-cases-link]").forEach(function (el) {
      el.href = "mailto:" + text(cfg.casesEmail, text(cfg.email));
      if (!el.textContent.trim()) { el.textContent = text(cfg.casesEmail, text(cfg.email)); }
    });
    $$("[data-phone-link]").forEach(function (el) {
      el.href = "tel:" + text(cfg.phoneHref, text(cfg.phone));
      if (!el.textContent.trim()) { el.textContent = text(cfg.phone); }
    });

    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

    $$("[data-social]").forEach(function (el) {
      var key = el.getAttribute("data-social");
      var url = cfg.social && cfg.social[key];
      if (url) { el.href = url; el.hidden = false; } else { el.hidden = true; }
    });
  }

  /* ---------- Header scroll state ---------- */
  function initHeader() {
    var header = $(".site-header");
    if (!header) { return; }

    function update() {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* ---------- Active navigation link ---------- */
  function initActiveNav() {
    var page = window.location.pathname.split("/").pop() || "index.html";
    $$(".nav__link, .mobile-menu__links a").forEach(function (link) {
      var href = (link.getAttribute("href") || "").split("#")[0].split("?")[0];
      if (href === page) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
    });
  }

  /* ---------- Mobile menu ---------- */
  function initMobileMenu() {
    var toggle = $(".menu-toggle");
    var menu = $("#mobile-menu");
    if (!toggle || !menu) { return; }

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", String(!open));
      if (open) { menu.removeAttribute("inert"); } else { menu.setAttribute("inert", ""); }
      document.body.classList.toggle("nav-open", open);
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    $$("a", menu).forEach(function (link) {
      link.addEventListener("click", function () { setOpen(false); });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 920 && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
      }
    });

    setOpen(false);
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var items = $$(".reveal");
    if (!items.length) { return; }

    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- FAQ: keep one answer open per group ---------- */
  function initFaqGroups() {
    $$("[data-faq-group]").forEach(function (group) {
      $$("details", group).forEach(function (item) {
        item.addEventListener("toggle", function () {
          if (!item.open) { return; }
          $$("details[open]", group).forEach(function (other) {
            if (other !== item) { other.open = false; }
          });
        });
      });
    });
  }

  /* ---------- Form validation ---------- */
  function validateForm(form) {
    var firstInvalid = null;

    $$("[required]", form).forEach(function (field) {
      var valid = true;

      if (field.type === "checkbox") {
        valid = field.checked;
      } else if (field.type === "radio") {
        valid = !!form.querySelector('input[name="' + field.name + '"]:checked');
      } else {
        valid = field.value.trim() !== "";
        if (valid && field.type === "email") {
          valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim());
        }
      }

      var wrap = field.closest(".field");
      if (wrap) { wrap.classList.toggle("field--error", !valid); }

      if (!valid && !firstInvalid) { firstInvalid = field; }
    });

    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: false });
      return false;
    }
    return true;
  }

  function clearErrorOnInput(form) {
    $$("input, select, textarea", form).forEach(function (field) {
      var eventName = field.type === "checkbox" || field.type === "radio" ? "change" : "input";
      field.addEventListener(eventName, function () {
        var wrap = field.closest(".field");
        if (wrap) { wrap.classList.remove("field--error"); }
      });
    });
  }

  function setStatus(form, type, message) {
    var status = $("[data-form-status]", form);
    if (!status) { return; }
    status.hidden = false;
    status.className = "form-status form-status--" + type;
    status.innerHTML =
      (type === "success"
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/></svg>') +
      "<span>" + message + "</span>";
    status.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ---------- Contact form ---------- */
  function initContactForm() {
    var form = $("[data-contact-form]");
    if (!form) { return; }

    clearErrorOnInput(form);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validateForm(form)) { return; }

      var button = $('button[type="submit"]', form);
      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var topic = String(data.get("topic") || "General enquiry");
      var message = String(data.get("message") || "").trim();

      var body =
        "Name: " + name + "\n" +
        "Email: " + email + "\n" +
        "Topic: " + topic + "\n\n" +
        message + "\n\n" +
        "— Sent from the Sentinel Recovery website";

      var address = text(cfg.email, "hello@sentineltrecovery.com");
      var target = mailto(address, "Website enquiry — " + topic, body);

      if (button) { button.disabled = true; }

      if (cfg.contactEndpoint) {
        fetch(cfg.contactEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name, email: email, topic: topic, message: message })
        }).then(function (response) {
          if (!response.ok) { throw new Error("Request failed"); }
          form.reset();
          setStatus(form, "success", "Thank you — your message has been received. We reply within " + text(cfg.responseTime, "one business day") + ".");
        }).catch(function () {
          window.location.href = target;
          setStatus(form, "success", "Your email app should open with your message ready to send. If it does not, email us directly at " + address + ".");
        }).then(function () {
          if (button) { button.disabled = false; }
        });
      } else {
        window.location.href = target;
        setStatus(form, "success", "Your email app should open with your message ready to send. If it does not, email us directly at <a href=\"mailto:" + address + "\">" + address + "</a>.");
        if (button) { button.disabled = false; }
      }
    });
  }

  /* ---------- Case status request ---------- */
  function initStatusForm() {
    var form = $("[data-status-form]");
    if (!form) { return; }

    clearErrorOnInput(form);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validateForm(form)) { return; }

      var data = new FormData(form);
      var caseId = String(data.get("caseId") || "").trim().toUpperCase();
      var email = String(data.get("email") || "").trim();
      var address = text(cfg.casesEmail, text(cfg.email, "cases@sentineltrecovery.com"));
      var button = $('button[type="submit"]', form);
      var result = $("[data-status-result]", form.parentNode) || $("[data-status-result]");

      var body =
        "Case reference: " + caseId + "\n" +
        "Email on file: " + email + "\n\n" +
        "Please send me a status update on my case.\n\n" +
        "— Sent from the Sentinel Recovery website";

      var target = mailto(address, "Case status request — " + caseId, body);

      function showReady() {
        if (!result) { return; }
        result.hidden = false;
        result.innerHTML =
          "<h3>Request ready to send</h3>" +
          "<p>For your security, case updates are only sent to the email address on file. Your email app should open with a request for <strong>" + escapeHtml(caseId) + "</strong>.</p>" +
          "<p><a class=\"link-arrow\" href=\"" + target + "\">Open the email request again</a></p>";
      }

      if (button) { button.disabled = true; }

      if (cfg.statusEndpoint) {
        fetch(cfg.statusEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ caseId: caseId, email: email })
        }).then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (payload) {
            if (!response.ok) { throw new Error("Request failed"); }
            return payload;
          });
        }).then(function () {
          if (result) {
            result.hidden = false;
            result.innerHTML =
              "<h3>Request received</h3>" +
              "<p>Thanks. We have recorded your request for <strong>" + escapeHtml(caseId) + "</strong>. Case updates are only sent to the email address on file, so please check the inbox you used.</p>" +
              "<p>If the reference and email address match our records, a team member will respond. We will never ask you for passwords, one-time codes or payments.</p>";
          }
          form.reset();
        }).catch(function () {
          showReady();
          window.location.href = target;
        }).then(function () {
          if (button) { button.disabled = false; }
        });
      } else {
        showReady();
        window.location.href = target;
        if (button) { button.disabled = false; }
      }
    });
  }

  /* ---------- Generic copy buttons ---------- */
  function initCopyButtons() {
    $$("[data-copy]").forEach(function (button) {
      button.addEventListener("click", function () {
        var value = button.getAttribute("data-copy");
        if (!value) { return; }

        function done() {
          var original = button.innerHTML;
          button.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg> Copied';
          window.setTimeout(function () { button.innerHTML = original; }, 1800);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(done).catch(function () {});
        } else {
          var input = document.createElement("textarea");
          input.value = value;
          input.setAttribute("readonly", "");
          input.style.position = "fixed";
          input.style.opacity = "0";
          document.body.appendChild(input);
          input.select();
          try { document.execCommand("copy"); done(); } catch (error) { /* no-op */ }
          document.body.removeChild(input);
        }
      });
    });
  }

  /* ---------- Print: expand every collapsed section ---------- */
  function initPrintExpansion() {
    var opened = [];

    function expand() {
      opened = [];
      $$("details").forEach(function (item) {
        if (!item.open) {
          item.open = true;
          opened.push(item);
        }
      });
    }

    function restore() {
      opened.forEach(function (item) { item.open = false; });
      opened = [];
    }

    if (window.matchMedia) {
      window.addEventListener("beforeprint", expand);
      window.addEventListener("afterprint", restore);
      var query = window.matchMedia("print");
      if (query.addEventListener) {
        query.addEventListener("change", function (event) {
          if (event.matches) { expand(); } else { restore(); }
        });
      }
    }
  }

  /* ---------- Back to top ---------- */
  function initBackToTop() {
    if ($(".back-to-top")) return;
    var btn = document.createElement("button");
    btn.className = "back-to-top";
    btn.type = "button";
    btn.setAttribute("aria-label", "Back to top");
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
    document.body.appendChild(btn);

    function update() {
      btn.classList.toggle("is-visible", window.scrollY > 600);
    }
    window.addEventListener("scroll", update, { passive: true });
    update();
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  }

  /* ---------- Local storage notice ---------- */
  function initStorageNotice() {
    if ($(".storage-notice")) return;
    var path = window.location.pathname.toLowerCase();
    var onReport = path.indexOf("report") !== -1;
    var seen = false;
    try { seen = localStorage.getItem("sr_storage_notice") === "1"; } catch (e) {}
    if (!onReport || seen) return;

    var box = document.createElement("div");
    box.className = "storage-notice is-visible";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Privacy notice");
    box.innerHTML =
      '<p><strong>Local draft saving.</strong> This report form saves a draft on this device so you do not lose your progress. Nothing is sent until you submit. See our <a href="privacy.html">Privacy Policy</a>.</p>' +
      '<div class="storage-notice__actions">' +
        '<button type="button" class="btn btn--primary btn--small" data-storage-ok>OK</button>' +
        '<button type="button" class="btn btn--secondary btn--small" data-storage-dismiss>Dismiss</button>' +
      '</div>';
    document.body.appendChild(box);

    function close(save) {
      if (save) { try { localStorage.setItem("sr_storage_notice", "1"); } catch (e) {} }
      box.remove();
    }
    box.querySelector("[data-storage-ok]").addEventListener("click", function () { close(true); });
    box.querySelector("[data-storage-dismiss]").addEventListener("click", function () { close(true); });
  }

  /* ---------- FAQ search ---------- */
  function initFaqSearch() {
    var input = $("[data-faq-search]");
    if (!input) return;
    var scope = $("main") || document;
    var items = $$("details", scope);
    var groups = $$("[data-faq-group]", scope);
    var empty = $("[data-faq-empty]");

    function run() {
      var q = input.value.trim().toLowerCase();
      var visible = 0;
      items.forEach(function (item) {
        var haystack = item.textContent.toLowerCase();
        var match = !q || haystack.indexOf(q) !== -1;
        item.classList.toggle("is-hidden-by-filter", !match);
        if (match) visible += 1;
      });
      groups.forEach(function (group) {
        var hasVisible = $$("details:not(.is-hidden-by-filter)", group).length > 0;
        var section = q ? group.closest("section") : null;
        group.classList.toggle("is-hidden-by-filter", !hasVisible);
        if (section) { section.classList.toggle("is-hidden-by-filter", !hasVisible); }
      });
      if (empty) empty.classList.toggle("is-visible", visible === 0);
    }
    input.addEventListener("input", run);
  }

  /* ---------- Case study filters ---------- */
  function initCaseFilters() {
    var bar = $("[data-case-filters]");
    if (!bar) return;
    var buttons = $$("[data-filter]", bar);
    var cards = $$("[data-case-category]");

    function apply(filter) {
      buttons.forEach(function (btn) {
        var active = btn.getAttribute("data-filter") === filter;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      cards.forEach(function (card) {
        var cat = card.getAttribute("data-case-category");
        var show = filter === "all" || cat === filter;
        card.classList.toggle("is-hidden-by-filter", !show);
      });
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () { apply(btn.getAttribute("data-filter")); });
    });
  }

  /* ---------- Animated counters ---------- */
  function initCounters() {
    var counters = $$("[data-count]");
    if (!counters.length) return;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function animate(el) {
      var target = parseFloat(el.getAttribute("data-count"));
      var suffix = el.getAttribute("data-suffix") || "";
      var prefix = el.getAttribute("data-prefix") || "";
      var decimals = String(el.getAttribute("data-count")).indexOf(".") !== -1 ? 1 : 0;
      if (reduce || !isFinite(target)) { el.textContent = prefix + target + suffix; return; }
      var start = 0;
      var duration = 1400;
      var startTime = null;
      function step(ts) {
        if (!startTime) startTime = ts;
        var p = Math.min((ts - startTime) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        var value = start + (target - start) * eased;
        el.textContent = prefix + value.toFixed(decimals) + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    if (!("IntersectionObserver" in window)) {
      counters.forEach(animate);
      return;
    }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animate(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { obs.observe(el); });
  }

  /* ---------- Mobile sticky report CTA ---------- */
  function initMobileCta() {
    var path = window.location.pathname.toLowerCase();
    if (path.indexOf("report") !== -1) return;
    if ($(".mobile-cta")) return;
    var bar = document.createElement("div");
    bar.className = "mobile-cta";
    bar.innerHTML = '<a class="btn btn--primary" href="report.html">Report a scam — free assessment</a>';
    document.body.appendChild(bar);
  }

  /* ---------- Init ---------- */
  hydrateConfig();
  initHeader();
  initActiveNav();
  initMobileMenu();
  initReveal();
  initFaqGroups();
  initContactForm();
  initStatusForm();
  initCopyButtons();
  initPrintExpansion();
  initBackToTop();
  initStorageNotice();
  initFaqSearch();
  initCaseFilters();
  initCounters();
  initMobileCta();
})();
