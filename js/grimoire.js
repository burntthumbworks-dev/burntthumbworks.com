/* ==========================================================================
   BURNT THUMB WORKS — DIGITAL GRIMOIRE INTERACTIVE ENGINE
   Vanilla JavaScript · Zero dependencies
   - Interactive Folio / Chapter switching (tabs, prev/next, keyboard, hash)
   - Bound Table of Contents (Folio Index drawer)
   - Interactive Marginalia / Scholia annotation highlighting
   - Mobile navigation & dynamic copyright year
   ========================================================================== */
(function () {
  "use strict";

  var BOOKMARK_KEY = "btw_grimoire_folio_v1";

  // --------------------------------------------------------------------------
  // 1. Dynamic copyright year
  // --------------------------------------------------------------------------
  var yearNodes = document.querySelectorAll("[data-year]");
  var currentYear = String(new Date().getFullYear());
  for (var y = 0; y < yearNodes.length; y++) {
    yearNodes[y].textContent = currentYear;
  }

  // --------------------------------------------------------------------------
  // 2. Mobile Navigation Toggle
  // --------------------------------------------------------------------------
  var navBtn = document.querySelector("[data-mobile-nav-toggle]");
  var navEl = document.getElementById("grimoire-nav");

  function closeMobileNav() {
    if (!navBtn || !navEl) return;
    navEl.classList.remove("is-open");
    navBtn.setAttribute("aria-expanded", "false");
    navBtn.setAttribute("aria-label", "Open navigation");
  }

  if (navBtn && navEl) {
    navBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = navEl.classList.toggle("is-open");
      navBtn.setAttribute("aria-expanded", open ? "true" : "false");
      navBtn.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });

    navEl.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMobileNav();
    });

    document.addEventListener("click", function (e) {
      if (navEl.classList.contains("is-open") && !navEl.contains(e.target) && !navBtn.contains(e.target)) {
        closeMobileNav();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 720) closeMobileNav();
    });
  }

  // --------------------------------------------------------------------------
  // 3. Bound Folio Index Drawer (Table of Contents)
  // --------------------------------------------------------------------------
  var tocBackdrop = document.getElementById("folio-index-drawer");
  var tocOpenBtns = document.querySelectorAll("[data-toc-open]");
  var tocCloseBtn = tocBackdrop ? tocBackdrop.querySelector("[data-toc-close]") : null;
  var lastFocusedEl = null;

  function openToc() {
    if (!tocBackdrop) return;
    closeMobileNav();
    lastFocusedEl = document.activeElement;
    tocBackdrop.hidden = false;
    // Allow layout before transitioning opacity
    window.requestAnimationFrame(function () {
      tocBackdrop.setAttribute("data-open", "true");
    });
    for (var i = 0; i < tocOpenBtns.length; i++) {
      tocOpenBtns[i].setAttribute("aria-expanded", "true");
    }
    if (tocCloseBtn) tocCloseBtn.focus();
  }

  function closeToc() {
    if (!tocBackdrop || tocBackdrop.getAttribute("data-open") !== "true") return;
    tocBackdrop.setAttribute("data-open", "false");
    for (var i = 0; i < tocOpenBtns.length; i++) {
      tocOpenBtns[i].setAttribute("aria-expanded", "false");
    }
    window.setTimeout(function () {
      if (tocBackdrop.getAttribute("data-open") !== "true") {
        tocBackdrop.hidden = true;
      }
    }, 200);
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  for (var b = 0; b < tocOpenBtns.length; b++) {
    tocOpenBtns[b].addEventListener("click", function () {
      if (tocBackdrop && tocBackdrop.getAttribute("data-open") === "true") {
        closeToc();
      } else {
        openToc();
      }
    });
  }

  if (tocCloseBtn) {
    tocCloseBtn.addEventListener("click", closeToc);
  }

  if (tocBackdrop) {
    tocBackdrop.addEventListener("click", function (e) {
      if (e.target === tocBackdrop) closeToc();
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeToc();
      closeMobileNav();
    }
  });

  // --------------------------------------------------------------------------
  // 4. Interactive Folio Reader (Grimoire Home Chapter Switcher)
  // --------------------------------------------------------------------------
  var reader = document.querySelector("[data-folio-reader]");
  if (reader) {
    var tabs = Array.prototype.slice.call(reader.querySelectorAll("[data-folio-tab]"));
    var panels = Array.prototype.slice.call(reader.querySelectorAll("[data-folio-panel]"));
    var prevBtn = reader.querySelector("[data-folio-prev]");
    var nextBtn = reader.querySelector("[data-folio-next]");
    var counterEl = reader.querySelector("[data-folio-counter]");
    var romanNumerals = ["I", "II", "III", "IV", "V"];
    var currentIndex = 0;

    function activateFolio(idx, options) {
      options = options || {};
      if (!tabs.length || !panels.length) return;
      var safeIdx = ((idx % panels.length) + panels.length) % panels.length;
      currentIndex = safeIdx;

      for (var i = 0; i < tabs.length; i++) {
        var isActive = i === safeIdx;
        tabs[i].setAttribute("aria-selected", isActive ? "true" : "false");
        tabs[i].setAttribute("tabindex", isActive ? "0" : "-1");
      }

      for (var p = 0; p < panels.length; p++) {
        var panel = panels[p];
        if (p === safeIdx) {
          panel.hidden = false;
          panel.classList.remove("is-turning");
          if (options.animate !== false) {
            void panel.offsetWidth;
            panel.classList.add("is-turning");
          }
        } else {
          panel.hidden = true;
          panel.classList.remove("is-turning");
        }
      }

      if (counterEl) {
        var tabLabel = (tabs[safeIdx].textContent || "").replace(/\s+/g, " ").trim();
        counterEl.textContent = tabLabel + " (" + (safeIdx + 1) + " of " + panels.length + ")";
      }

      if (options.save !== false) {
        try {
          window.localStorage.setItem(BOOKMARK_KEY, String(safeIdx));
        } catch (err) {
          /* localStorage may be unavailable */
        }
      }

      if (options.updateHash) {
        var id = panels[safeIdx].getAttribute("data-folio-slug");
        if (id && window.history && window.history.replaceState) {
          window.history.replaceState(null, "", "#" + id);
        }
      }

      if (options.scrollIntoView) {
        reader.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        activateFolio(index, { animate: true, updateHash: true });
      });

      tab.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          var next = (index + 1) % tabs.length;
          activateFolio(next, { animate: true, updateHash: true });
          tabs[next].focus();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          var prev = (index - 1 + tabs.length) % tabs.length;
          activateFolio(prev, { animate: true, updateHash: true });
          tabs[prev].focus();
        }
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        activateFolio(currentIndex - 1, { animate: true, updateHash: true });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        activateFolio(currentIndex + 1, { animate: true, updateHash: true });
      });
    }

    // Allow jump triggers anywhere on the page (frontispiece or register)
    var jumpBtns = document.querySelectorAll("[data-folio-jump]");
    for (var j = 0; j < jumpBtns.length; j++) {
      jumpBtns[j].addEventListener("click", function (e) {
        var targetSlug = this.getAttribute("data-folio-jump");
        for (var k = 0; k < panels.length; k++) {
          if (panels[k].getAttribute("data-folio-slug") === targetSlug) {
            e.preventDefault();
            activateFolio(k, { animate: true, updateHash: true, scrollIntoView: true });
            break;
          }
        }
      });
    }

    // Bracket keyboard navigation when not typing in an input
    document.addEventListener("keydown", function (e) {
      var tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (tocBackdrop && tocBackdrop.getAttribute("data-open") === "true") return;
      if (e.key === "]") {
        activateFolio(currentIndex + 1, { animate: true, updateHash: true });
      } else if (e.key === "[") {
        activateFolio(currentIndex - 1, { animate: true, updateHash: true });
      }
    });

    // Initial folio from URL hash or saved ribbon bookmark
    var initialIdx = 0;
    var hash = (window.location.hash || "").replace(/^#/, "");
    var hashMatched = false;
    if (hash) {
      for (var h = 0; h < panels.length; h++) {
        if (panels[h].getAttribute("data-folio-slug") === hash) {
          initialIdx = h;
          hashMatched = true;
          break;
        }
      }
    }
    if (!hashMatched) {
      try {
        var saved = window.localStorage.getItem(BOOKMARK_KEY);
        if (saved !== null) {
          var parsed = parseInt(saved, 10);
          if (!isNaN(parsed) && parsed >= 0 && parsed < panels.length) {
            initialIdx = parsed;
          }
        }
      } catch (err) {
        /* ignore */
      }
    }
    activateFolio(initialIdx, { animate: false, save: false });
  }

  // --------------------------------------------------------------------------
  // 5. Interactive Marginalia / Scholia Callouts
  // --------------------------------------------------------------------------
  var noteRefs = document.querySelectorAll("[data-note-target]");
  for (var n = 0; n < noteRefs.length; n++) {
    noteRefs[n].addEventListener("click", function () {
      var targetId = this.getAttribute("data-note-target");
      var noteEl = document.getElementById(targetId);
      if (!noteEl) return;

      var alreadyLit = noteEl.classList.contains("scholia-note--lit");
      var scope = noteEl.closest(".folio-frame") || document;
      var allLit = scope.querySelectorAll(".scholia-note--lit");
      for (var a = 0; a < allLit.length; a++) {
        allLit[a].classList.remove("scholia-note--lit");
      }
      var allRefs = scope.querySelectorAll("[data-note-target]");
      for (var r = 0; r < allRefs.length; r++) {
        allRefs[r].setAttribute("aria-expanded", "false");
      }

      if (!alreadyLit) {
        noteEl.classList.add("scholia-note--lit");
        this.setAttribute("aria-expanded", "true");
        if (window.innerWidth <= 880) {
          noteEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // 6. Assembled studio correspondence links (if present)
  // --------------------------------------------------------------------------
  var addr = ["burntthumbworks", "gmail.com"].join("@");
  var mailEls = document.querySelectorAll("[data-email]");
  for (var m = 0; m < mailEls.length; m++) {
    var el = mailEls[m];
    var subj = el.getAttribute("data-subject") || "Studio correspondence — Burnt Thumb Works";
    el.setAttribute("href", "mailto:" + addr + "?subject=" + encodeURIComponent(subj));
    if (el.hasAttribute("data-email-label")) {
      el.textContent = addr;
    }
  }
})();
