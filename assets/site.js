/* 풀리다 — shared site interactions */
(function () {
  "use strict";

  // Enables reveal-on-scroll styles only when JS is running.
  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // Sticky header border/shadow once the page is scrolled.
  var header = document.querySelector(".site-header");
  function updateHeader() {
    if (!header) return;
    if (window.scrollY > 8) {
      header.classList.add("is-scrolled");
    } else {
      header.classList.remove("is-scrolled");
    }
  }
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  // Mobile menu.
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function closeNav() {
    if (!toggle || !nav) return;
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "메뉴 열기");
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var willOpen = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", willOpen);
      toggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      toggle.setAttribute("aria-label", willOpen ? "메뉴 닫기" : "메뉴 열기");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeNav();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 920) closeNav();
    });
  }

  // FAQ accordion — one answer open at a time.
  var faqs = Array.prototype.slice.call(
    document.querySelectorAll("details.faq-item")
  );
  faqs.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      faqs.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  // Reviews — mark photo cards so real review images fill the frame.
  var reviewOpeners = Array.prototype.slice.call(
    document.querySelectorAll("[data-review-open]")
  );
  reviewOpeners.forEach(function (el) {
    if (el.querySelector("img")) el.classList.add("has-photo");
  });

  // Reviews — "후기 더 보기" toggle.
  var moreButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-review-more]")
  );
  moreButtons.forEach(function (btn) {
    var gallery = btn.closest("[data-review-gallery]");
    var extras = gallery
      ? Array.prototype.slice.call(
          gallery.querySelectorAll("[data-review-extra]")
        )
      : [];
    if (!extras.length) {
      btn.hidden = true;
      return;
    }
    btn.addEventListener("click", function () {
      var expanded = btn.getAttribute("aria-expanded") === "true";
      extras.forEach(function (item) {
        item.hidden = expanded;
        if (!expanded) item.classList.add("is-visible");
      });
      if (gallery) gallery.classList.toggle("is-expanded", !expanded);
      btn.setAttribute("aria-expanded", expanded ? "false" : "true");
      var label = btn.querySelector("[data-review-more-label]");
      if (label) label.textContent = expanded ? "후기 더 보기" : "후기 접기";
      if (expanded && gallery && typeof gallery.scrollIntoView === "function") {
        gallery.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start"
        });
      }
    });
  });

  // Reviews — lightbox modal. A review card opened here shows the full image
  // (or, while placeholders are still in place, a larger preview of the card).
  var lightbox = null;
  var lastFocused = null;

  function ensureLightbox() {
    if (lightbox) return lightbox;
    lightbox = document.createElement("div");
    lightbox.className = "lightbox";
    lightbox.id = "review-lightbox";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "후기 크게 보기");
    lightbox.hidden = true;
    lightbox.innerHTML =
      '<div class="lightbox-backdrop" data-lightbox-close></div>' +
      '<div class="lightbox-dialog">' +
      '<button type="button" class="lightbox-close" data-lightbox-close aria-label="후기 닫기">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>' +
      "</button>" +
      '<figure class="lightbox-figure">' +
      '<div class="lightbox-media"></div>' +
      '<figcaption class="lightbox-caption"></figcaption>' +
      "</figure>" +
      "</div>";
    document.body.appendChild(lightbox);
    lightbox.addEventListener("click", function (e) {
      if (e.target.closest("[data-lightbox-close]")) closeLightbox();
    });
    return lightbox;
  }

  function openLightbox(trigger) {
    var box = ensureLightbox();
    var item = trigger.closest("[data-review-item]");
    var media = box.querySelector(".lightbox-media");
    var caption = box.querySelector(".lightbox-caption");
    var img = trigger.querySelector("img");
    var src =
      trigger.getAttribute("data-review-src") ||
      (img ? img.currentSrc || img.src : "");

    media.innerHTML = "";
    if (src) {
      var full = document.createElement("img");
      full.src = src;
      full.alt = img ? img.alt : trigger.getAttribute("aria-label") || "";
      media.appendChild(full);
    } else {
      var holder = document.createElement("div");
      holder.className = "lightbox-placeholder";
      holder.innerHTML = trigger.innerHTML;
      media.appendChild(holder);
    }

    var sourceCaption = item ? item.querySelector(".review-caption") : null;
    caption.innerHTML = sourceCaption ? sourceCaption.innerHTML : "";

    lastFocused = document.activeElement;
    box.hidden = false;
    document.body.classList.add("lightbox-open");
    var closeBtn = box.querySelector(".lightbox-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }

  reviewOpeners.forEach(function (el) {
    el.addEventListener("click", function () {
      openLightbox(el);
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeLightbox();
    if (e.key === "Tab" && lightbox && !lightbox.hidden) {
      e.preventDefault();
      var closeBtn = lightbox.querySelector(".lightbox-close");
      if (closeBtn) closeBtn.focus();
    }
  });

  // Reveal on scroll.
  var revealItems = Array.prototype.slice.call(
    document.querySelectorAll("[data-reveal]")
  );
  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealItems.forEach(function (el) {
      el.classList.add("is-visible");
    });
    return;
  }
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealItems.forEach(function (el) {
    observer.observe(el);
  });
})();
