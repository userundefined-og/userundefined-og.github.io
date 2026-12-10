(function () {
  function getGalleryRoot() {
    return (
      document.querySelector("article.page.single") ||
      document.getElementById("content")
    );
  }

  function syncLightGalleryTheme() {
    var isDark =
      document.documentElement.classList.contains("dark") ||
      document.body.getAttribute("theme") === "dark";
    var items = document.querySelectorAll("a.lightgallery[data-dark-src]");
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      var nextSrc = isDark
        ? el.getAttribute("data-dark-src")
        : el.getAttribute("data-light-src");
      if (nextSrc) {
        el.setAttribute("href", nextSrc);
        el.setAttribute("data-thumbnail", nextSrc);
      }
    }

    var galleryRoot = getGalleryRoot();
    var lgUid = galleryRoot && galleryRoot.getAttribute("lg-uid");
    var lgInstance = lgUid && window.lgData && window.lgData[lgUid];
    if (lgInstance && lgInstance.lGalleryOn && lgInstance.outer) {
      var slides = lgInstance.outer.querySelectorAll(".lg-item");
      var thumbs = lgInstance.outer.querySelectorAll(".lg-thumb-item img");
      for (var j = 0; j < lgInstance.items.length; j++) {
        var item = lgInstance.items[j];
        var nextItemSrc = item.getAttribute("href") || item.getAttribute("data-src");
        if (!nextItemSrc) continue;
        var slideImg = slides[j] && slides[j].querySelector(".lg-image");
        if (slideImg && slideImg.getAttribute("src") !== nextItemSrc) {
          slideImg.setAttribute("src", nextItemSrc);
        }
        var thumbSrc = item.getAttribute("data-thumbnail") || nextItemSrc;
        if (thumbs[j] && thumbs[j].getAttribute("src") !== thumbSrc) {
          thumbs[j].setAttribute("src", thumbSrc);
        }
      }
      var dl = document.getElementById("lg-download");
      var activeItem = lgInstance.items[lgInstance.index];
      var activeSrc =
        activeItem &&
        (activeItem.getAttribute("href") || activeItem.getAttribute("data-src"));
      if (dl && activeSrc) {
        dl.setAttribute("href", activeSrc);
      }
    }
  }

  function initLightGalleryHooks() {
    var galleryRoot = getGalleryRoot();
    if (!galleryRoot) return;

    galleryRoot.addEventListener("onBeforeOpen", function () {
      syncLightGalleryTheme();
      document.documentElement.classList.add("lg-on");
    });

    galleryRoot.addEventListener("onBeforeClose", function () {
      document.documentElement.classList.remove("lg-on");
    });

    galleryRoot.addEventListener("onCloseAfter", function () {
      document.documentElement.classList.remove("lg-on");
    });

    galleryRoot.addEventListener("onAferAppendSlide", function (e) {
      var idx = e.detail && e.detail.index;
      if (typeof idx !== "number") return;
      var slides = document.querySelectorAll(".lg-outer .lg-item");
      var img = slides[idx] && slides[idx].querySelector(".lg-image");
      if (!img) return;

      var markIfScalableSvg = function () {
        var src = img.getAttribute("src") || "";
        if (src.toLowerCase().indexOf(".svg") !== -1 && img.naturalWidth >= 400) {
          img.classList.add("lg-svg-scalable");
        }
      };

      if (img.complete && img.naturalWidth) {
        markIfScalableSvg();
      } else {
        img.addEventListener("load", markIfScalableSvg, { once: true });
      }
    });
  }

  function initWidgetLightbox() {
    var activeWidget = null;
    var placeholder = null;
    var backdrop = null;
    var overlay = null;
    var lastTrigger = null;
    var savedScrollY = 0;
    var prevBodyStyle = null;
    var mouseDownOutside = false;

    function syncOverlayViewport() {
      if (!overlay) return;
      var vv = window.visualViewport;
      if (vv && vv.height > 0 && vv.width > 0) {
        overlay.style.top = Math.round(vv.offsetTop) + "px";
        overlay.style.left = Math.round(vv.offsetLeft) + "px";
        overlay.style.width = Math.round(vv.width) + "px";
        overlay.style.height = Math.round(vv.height) + "px";
        overlay.style.right = "auto";
        overlay.style.bottom = "auto";
      } else {
        overlay.style.top = "0";
        overlay.style.left = "0";
        overlay.style.right = "0";
        overlay.style.bottom = "0";
        overlay.style.width = "";
        overlay.style.height = "";
      }
    }

    function bindViewportSync() {
      window.addEventListener("resize", syncOverlayViewport);
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", syncOverlayViewport);
        window.visualViewport.addEventListener("scroll", syncOverlayViewport);
      }
    }

    function unbindViewportSync() {
      window.removeEventListener("resize", syncOverlayViewport);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", syncOverlayViewport);
        window.visualViewport.removeEventListener("scroll", syncOverlayViewport);
      }
    }

    function syncToggleButtons(widget, isOpen) {
      var btns = widget.querySelectorAll("[data-lightbox-toggle]");
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute("aria-expanded", isOpen ? "true" : "false");
        btns[i].setAttribute("aria-label", isOpen ? "Zoom out" : "Zoom in");
        btns[i].setAttribute("title", isOpen ? "Zoom out (Esc)" : "Zoom in");
      }
    }

    function lockDocumentScroll() {
      savedScrollY = window.scrollY || window.pageYOffset || 0;
      var scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      prevBodyStyle = {
        position: document.body.style.position,
        top: document.body.style.top,
        left: document.body.style.left,
        right: document.body.style.right,
        width: document.body.style.width,
        paddingRight: document.body.style.paddingRight
      };
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = scrollbarWidth + "px";
      }
      document.documentElement.classList.add("lg-widget-open");
      document.body.classList.add("lg-widget-open");
      document.body.style.position = "fixed";
      document.body.style.top = -savedScrollY + "px";
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
    }

    function unlockDocumentScroll() {
      var htmlEl = document.documentElement;
      var prevScrollBehavior = htmlEl.style.scrollBehavior;
      htmlEl.style.scrollBehavior = "auto";

      htmlEl.classList.remove("lg-widget-open");
      document.body.classList.remove("lg-widget-open");
      if (prevBodyStyle) {
        document.body.style.position = prevBodyStyle.position;
        document.body.style.top = prevBodyStyle.top;
        document.body.style.left = prevBodyStyle.left;
        document.body.style.right = prevBodyStyle.right;
        document.body.style.width = prevBodyStyle.width;
        document.body.style.paddingRight = prevBodyStyle.paddingRight;
        prevBodyStyle = null;
      }
      window.scrollTo(0, savedScrollY);
      requestAnimationFrame(function () {
        htmlEl.style.scrollBehavior = prevScrollBehavior;
      });
    }

    function closeWidgetLightbox() {
      if (!activeWidget) return;
      var widget = activeWidget;
      var trigger = lastTrigger;
      var oldBackdrop = backdrop;
      var oldOverlay = overlay;

      unbindViewportSync();

      activeWidget = null;
      backdrop = null;
      overlay = null;
      lastTrigger = null;

      widget.classList.remove("is-lightbox");
      widget.removeAttribute("data-lightbox-open");
      syncToggleButtons(widget, false);

      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.insertBefore(widget, placeholder);
        placeholder.parentNode.removeChild(placeholder);
      }
      placeholder = null;

      widget.dispatchEvent(new CustomEvent("stp:relayout"));

      unlockDocumentScroll();

      if (oldBackdrop) oldBackdrop.classList.remove("in");
      if (oldOverlay) oldOverlay.classList.remove("is-visible");
      setTimeout(function () {
        if (oldBackdrop && oldBackdrop.parentNode) {
          oldBackdrop.parentNode.removeChild(oldBackdrop);
        }
        if (oldOverlay && oldOverlay.parentNode) {
          oldOverlay.parentNode.removeChild(oldOverlay);
        }
      }, 180);

      if (trigger && typeof trigger.focus === "function") {
        try {
          trigger.focus({ preventScroll: true });
        } catch (err) {
          trigger.focus();
        }
      }
    }

    function openWidgetLightbox(widget, trigger) {
      if (!widget || document.body.classList.contains("lg-on")) return;
      if (activeWidget === widget) {
        closeWidgetLightbox();
        return;
      }
      if (activeWidget) closeWidgetLightbox();

      var rect = widget.getBoundingClientRect();
      var computed = window.getComputedStyle(widget);
      placeholder = document.createElement("div");
      placeholder.className = "lg-widget-placeholder";
      placeholder.setAttribute("aria-hidden", "true");
      placeholder.style.height = rect.height + "px";
      placeholder.style.marginTop = computed.marginTop;
      placeholder.style.marginBottom = computed.marginBottom;
      widget.parentNode.insertBefore(placeholder, widget);

      lockDocumentScroll();

      backdrop = document.createElement("div");
      backdrop.className = "lg-backdrop lg-widget-backdrop";
      backdrop.addEventListener("touchmove", function (e) {
        e.preventDefault();
      }, { passive: false });

      overlay = document.createElement("div");
      overlay.className = "lg-widget-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      var label = widget.getAttribute("aria-label");
      if (label) overlay.setAttribute("aria-label", label);

      var stage = document.createElement("div");
      stage.className = "lg-widget-stage";
      overlay.appendChild(stage);

      document.body.appendChild(backdrop);
      document.body.appendChild(overlay);
      stage.appendChild(widget);

      activeWidget = widget;
      lastTrigger = trigger || null;
      widget.classList.add("is-lightbox");
      widget.setAttribute("data-lightbox-open", "true");
      syncToggleButtons(widget, true);
      syncOverlayViewport();
      bindViewportSync();
      widget.dispatchEvent(new CustomEvent("stp:relayout"));
      overlay.scrollTop = 0;
      widget.scrollTop = 0;

      overlay.addEventListener("mousedown", function (e) {
        mouseDownOutside = !widget.contains(e.target);
      });
      overlay.addEventListener("click", function (e) {
        if (mouseDownOutside && !widget.contains(e.target)) {
          closeWidgetLightbox();
        }
        mouseDownOutside = false;
      });

      requestAnimationFrame(function () {
        syncOverlayViewport();
        if (backdrop) backdrop.classList.add("in");
        if (overlay) overlay.classList.add("is-visible");
      });

      if (typeof widget.focus === "function") {
        try {
          widget.focus({ preventScroll: true });
        } catch (err) {
          widget.focus();
        }
      }
    }

    document.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest && e.target.closest("[data-lightbox-toggle]");
      if (!btn) return;
      var widget = btn.closest("[data-lightbox-widget], .stp-deck");
      if (!widget) return;
      e.preventDefault();
      if (activeWidget === widget) {
        closeWidgetLightbox();
      } else {
        openWidgetLightbox(widget, btn);
      }
    });

    window.addEventListener("keydown", function (e) {
      if (!activeWidget) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeWidgetLightbox();
      } else if (
        (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        !activeWidget.contains(e.target)
      ) {
        activeWidget.dispatchEvent(new KeyboardEvent("keydown", { key: e.key }));
      }
    });
    window.addEventListener("pagehide", function () {
      if (activeWidget) closeWidgetLightbox();
    });
  }

  syncLightGalleryTheme();
  initLightGalleryHooks();
  initWidgetLightbox();

  if (window.switchThemeEventSet) {
    window.switchThemeEventSet.add(syncLightGalleryTheme);
  }
  document.addEventListener("prerenderingchange", syncLightGalleryTheme);
  window.addEventListener("pageshow", syncLightGalleryTheme);
  window.addEventListener("storage", function (e) {
    if (e.key === "theme") syncLightGalleryTheme();
  });
})();
