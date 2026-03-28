/* ============================================================
   REFORMED ROOFING — script.js  V2 "The Modern Blueprint"
   All JS: Nav, Modal, Menu, Forms, Observers, Counters,
   Parallax, Gallery Tilt, Geolocation, Pulse, Analytics
   ============================================================ */

(function () {
  'use strict';

  /* ----------------------------------------------------------
     HELPERS
  ---------------------------------------------------------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return (ctx || document).querySelectorAll(sel); }
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia('(pointer: coarse)').matches;

  /* ----------------------------------------------------------
     1. LUCIDE ICONS
  ---------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    if (typeof lucide !== 'undefined') lucide.createIcons();
  });

  /* ----------------------------------------------------------
     2. FOOTER YEAR
  ---------------------------------------------------------- */
  var yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ----------------------------------------------------------
     4. STICKY NAV — hide on scroll down, show on scroll up
  ---------------------------------------------------------- */
  (function initNav() {
    var nav     = document.getElementById('nav');
    if (!nav) return;
    var lastY   = 0;
    var ticking = false;
    var THRESH  = 80;

    window.addEventListener('scroll', function () {
      if (ticking) return;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        if (y > THRESH && y > lastY) {
          nav.classList.add('nav-hidden');
        } else {
          nav.classList.remove('nav-hidden');
        }
        lastY   = y;
        ticking = false;
      });
      ticking = true;
    }, { passive: true });
  })();

  /* ----------------------------------------------------------
     5. MOBILE HAMBURGER MENU
     .active on <button>, .open on #menu-overlay — separate
  ---------------------------------------------------------- */
  (function initMenu() {
    var hamburger   = document.getElementById('hamburger');
    var overlay     = document.getElementById('menu-overlay');
    var closeBtn    = document.getElementById('menu-close');
    var mobileLinks = $$('.mobile-nav-link');
    if (!hamburger || !overlay) return;

    function openMenu() {
      overlay.hidden = false;
      // Allow display:flex to paint before adding .open for CSS transition
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          overlay.classList.add('open');
        });
      });
      hamburger.classList.add('active');
      hamburger.setAttribute('aria-expanded', 'true');
      hamburger.setAttribute('aria-label', 'Close menu');
      document.body.style.overflow = 'hidden';
      // Move focus into overlay
      var firstFocusable = overlay.querySelector('button, a, [tabindex]:not([tabindex="-1"])');
      if (firstFocusable) firstFocusable.focus();
    }

    function closeMenu() {
      overlay.classList.remove('open');
      hamburger.classList.remove('active');
      hamburger.setAttribute('aria-expanded', 'false');
      hamburger.setAttribute('aria-label', 'Open menu');
      document.body.style.overflow = '';
      hamburger.focus();
      // Hide after transition
      setTimeout(function () {
        if (!overlay.classList.contains('open')) overlay.hidden = true;
      }, 320);
    }

    hamburger.addEventListener('click', function () {
      overlay.hidden ? openMenu() : closeMenu();
    });

    if (closeBtn) closeBtn.addEventListener('click', closeMenu);

    mobileLinks.forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    // Mobile menu CTA trigger
    var menuCta = overlay.querySelector('.mobile-menu-cta');
    if (menuCta) {
      menuCta.addEventListener('click', function () {
        closeMenu();
        setTimeout(openModal, 320);
      });
    }

    // Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !overlay.hidden) closeMenu();
    });
  })();

  /* ----------------------------------------------------------
     6. ESTIMATE MODAL — single source of truth
  ---------------------------------------------------------- */
  var _modalTrigger = null; // element that opened modal

  function openModal(triggerEl) {
    var modal = document.getElementById('estimate-modal');
    if (!modal) return;
    _modalTrigger = triggerEl || document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    trapFocus(modal);

    if (typeof gtag === 'function') {
      gtag('event', 'modal_open', { trigger: _modalTrigger ? (_modalTrigger.textContent || '').trim().slice(0, 40) : '' });
    }
  }

  function closeModal() {
    var modal = document.getElementById('estimate-modal');
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    releaseFocus(modal);
    if (_modalTrigger) {
      _modalTrigger.focus();
      _modalTrigger = null;
    }
  }

  (function initModal() {
    var modal    = document.getElementById('estimate-modal');
    var closeBtn = document.getElementById('modal-close');
    if (!modal) return;

    // All .cta-trigger elements open modal — event delegation
    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('.cta-trigger');
      if (trigger && !trigger.closest('#menu-overlay')) {
        openModal(trigger);
      }
    });

    // Close button
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    // Overlay click
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    // Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  })();

  /* ----------------------------------------------------------
     7. FOCUS TRAP
  ---------------------------------------------------------- */
  var _trapHandler = null;

  function trapFocus(container) {
    var SELECTORS = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

    function focusable() {
      return Array.from(container.querySelectorAll(SELECTORS)).filter(function (el) {
        return !el.closest('[hidden]') && el.offsetParent !== null;
      });
    }

    var els = focusable();
    if (els.length) els[0].focus();

    _trapHandler = function (e) {
      if (e.key !== 'Tab') return;
      var list  = focusable();
      var first = list[0];
      var last  = list[list.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
      }
    };
    container.addEventListener('keydown', _trapHandler);
  }

  function releaseFocus(container) {
    if (container && _trapHandler) {
      container.removeEventListener('keydown', _trapHandler);
      _trapHandler = null;
    }
  }

  /* ----------------------------------------------------------
     8. INTERSECTION OBSERVER — fade-up, nav active, counters,
        scroll depth
  ---------------------------------------------------------- */
  (function initObservers() {

    /* 8a. Fade-up */
    var fadeEls = $$('.fade-up');
    if (fadeEls.length) {
      var fadeObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            fadeObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1 });
      fadeEls.forEach(function (el) { fadeObs.observe(el); });
    }

    /* 8b. Nav active links */
    var sections = $$('section[id]');
    var navLinks = $$('.nav-link');
    if (sections.length && navLinks.length) {
      var navObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.id;
            navLinks.forEach(function (link) {
              link.classList.toggle('active', link.getAttribute('href') === '#' + id);
            });
          }
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      sections.forEach(function (s) { navObs.observe(s); });
    }

    /* 8c. Stat counters — fire once */
    var statEls   = $$('.stat-number[data-target]');
    var statsDone = false;
    var statsBar  = document.getElementById('stats-bar');

    if (statEls.length && statsBar) {
      var statObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !statsDone) {
            statsDone = true;
            statEls.forEach(function (el) {
              var target = parseInt(el.dataset.target, 10);
              if (prefersReducedMotion) {
                el.textContent = target;
                return;
              }
              animateCount(el, target);
            });
            statObs.disconnect();
          }
        });
      }, { threshold: 0.4 });
      statObs.observe(statsBar);
    }

    function animateCount(el, target) {
      var duration   = 1500;
      var frameMs    = 1000 / 60;
      var totalFrames = Math.round(duration / frameMs);
      var frame = 0;
      var timer = setInterval(function () {
        frame++;
        var progress = frame / totalFrames;
        var eased    = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        el.textContent = Math.round(eased * target);
        if (frame >= totalFrames) {
          el.textContent = target;
          clearInterval(timer);
        }
      }, frameMs);
    }

    /* 8d. Scroll depth — GA4 */
    var sentinels = $$('.scroll-sentinel[data-depth]');
    if (sentinels.length) {
      var depthObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            if (typeof gtag === 'function') {
              gtag('event', 'scroll_depth', { depth_percent: entry.target.dataset.depth });
            }
            depthObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0 });
      sentinels.forEach(function (el) { depthObs.observe(el); });
    }

  })();

  /* ----------------------------------------------------------
     9. FAQ ACCORDION — event delegation, single listener
  ---------------------------------------------------------- */
  (function initFAQ() {
    var list = $('.faq-list');
    if (!list) return;

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.faq-question');
      if (!btn || !list.contains(btn)) return;

      var isOpen = btn.getAttribute('aria-expanded') === 'true';
      var answerId = btn.getAttribute('aria-controls');
      var answer   = document.getElementById(answerId);
      if (!answer) return;

      // Close all
      $$('.faq-question', list).forEach(function (b) {
        b.setAttribute('aria-expanded', 'false');
        var a = document.getElementById(b.getAttribute('aria-controls'));
        if (a) a.hidden = true;
      });

      // Toggle clicked
      if (!isOpen) {
        btn.setAttribute('aria-expanded', 'true');
        answer.hidden = false;
      }
    });
  })();

  /* ----------------------------------------------------------
     10. FORM HANDLING — validation + AbortController + Netlify
  ---------------------------------------------------------- */
  (function initForms() {

    function validateField(input) {
      var val  = input.value.trim();
      var type = input.type;
      var err  = '';

      if (input.required && !val) {
        err = 'This field is required.';
      } else if (type === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        err = 'Please enter a valid email address.';
      } else if (type === 'tel' && val && val.replace(/\D/g, '').length < 10) {
        err = 'Please enter a valid 10-digit phone number.';
      }

      // Find error element by naming convention
      var errId  = input.id + '-err';
      var errEl  = document.getElementById(errId);

      if (err) {
        input.classList.add('is-invalid');
        input.classList.remove('is-valid');
        if (errEl) errEl.textContent = err;
      } else if (val) {
        input.classList.remove('is-invalid');
        if (type !== 'select-one' && type !== 'tel') input.classList.add('is-valid');
        if (errEl) errEl.textContent = '';
      } else {
        input.classList.remove('is-invalid', 'is-valid');
        if (errEl) errEl.textContent = '';
      }

      return !err;
    }

    function validateForm(form) {
      var fields = form.querySelectorAll('input:not([name^="bot"]):not([type="hidden"]), select, textarea');
      var ok = true;
      fields.forEach(function (f) { if (!validateField(f)) ok = false; });
      return ok;
    }

    // Real-time validation
    document.addEventListener('input', function (e) {
      if (e.target.matches('input,select,textarea') && e.target.closest('form[data-netlify]')) {
        validateField(e.target);
      }
    });

    function setupForm(form, submitBtn, wrapEl, successEl) {
      if (!form || !submitBtn) return;
      var controller = null;

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validateForm(form)) return;

        if (controller) controller.abort();
        controller = new AbortController();

        var origText = submitBtn.textContent;
        submitBtn.textContent = 'Sending\u2026';
        submitBtn.disabled = true;

        fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(new FormData(form)).toString(),
          signal: controller.signal
        })
        .then(function (res) {
          if (!res.ok) throw new Error('Network error');
          // Success
          if (wrapEl)    wrapEl.hidden    = true;
          if (successEl) successEl.hidden = false;

          if (typeof gtag === 'function') {
            gtag('event', 'form_submit', { form_id: form.getAttribute('name') });
          }
          if (typeof fbq === 'function') {
            fbq('track', 'Lead');
          }
        })
        .catch(function (err) {
          if (err.name === 'AbortError') return;
          submitBtn.textContent = origText;
          submitBtn.disabled    = false;
          alert('Something went wrong. Please call us at (469) 629-9049.');
        });
      });

      window.addEventListener('pagehide', function () {
        if (controller) controller.abort();
      });
    }

    // Modal form
    setupForm(
      document.getElementById('modal-form'),
      document.getElementById('modal-submit'),
      document.getElementById('modal-form-wrap'),
      document.getElementById('modal-success')
    );

    // Footer form
    setupForm(
      document.getElementById('footer-form'),
      document.getElementById('footer-submit'),
      document.getElementById('footer-form'),
      document.getElementById('footer-form-success')
    );

  })();

  /* ----------------------------------------------------------
     11. PARALLAX — insurance strip background
  ---------------------------------------------------------- */
  (function initParallax() {
    if (prefersReducedMotion) return;
    var bg   = document.getElementById('insurance-parallax');
    var section = document.getElementById('insurance-strip');
    if (!bg || !section) return;

    var ticking = false;

    function update() {
      var rect   = section.getBoundingClientRect();
      var vh     = window.innerHeight;
      // Only move when section is in view
      if (rect.bottom < 0 || rect.top > vh) { ticking = false; return; }
      var progress = (vh - rect.top) / (vh + rect.height);
      var shift    = (progress - 0.5) * 80; // ±40px range, 60% scroll rate
      bg.style.transform = 'translateY(' + shift + 'px)';
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });

    update();
  })();

  /* ----------------------------------------------------------
     13. GEOLOCATION — dynamic headline city swap
  ---------------------------------------------------------- */
  (function initGeo() {
    var serviceAreas = [
      'dallas','lake highlands','university park','park cities',
      'preston hollow','lakewood','richardson','plano',
      'irving','frisco','forney','garland'
    ];

    var defaultHeadline = $('.headline-default');
    var geoHeadline     = $('.headline-geo');
    var geoCity         = document.getElementById('geo-city');

    if (!defaultHeadline || !geoHeadline || !geoCity) return;
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude;
      var lon = pos.coords.longitude;

      // Reverse geocode via open API — no backend needed
      fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat=' + lat + '&lon=' + lon, {
        headers: { 'Accept-Language': 'en' }
      })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var addr = data.address || {};
        var city = (addr.city || addr.town || addr.village || addr.suburb || '').toLowerCase().trim();

        var matched = serviceAreas.find(function (area) {
          return city.includes(area) || area.includes(city.split(' ')[0]);
        });

        if (matched) {
          var displayCity = matched.split(' ').map(function (w) {
            return w.charAt(0).toUpperCase() + w.slice(1);
          }).join(' ');

          geoCity.textContent = displayCity;
          defaultHeadline.hidden = true;
          geoHeadline.hidden     = false;
        }
      })
      .catch(function () { /* silent fallback */ });

    }, function () { /* permission denied — silent fallback */ }, {
      timeout: 5000,
      maximumAge: 3600000 // cache 1hr
    });
  })();

  /* ----------------------------------------------------------
     14. PHONE LINK TRACKING — event delegation
  ---------------------------------------------------------- */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('.phone-link');
    if (!link) return;
    if (typeof gtag === 'function') {
      gtag('event', 'call_click', {
        link_url:  link.getAttribute('href') || '',
        link_text: link.textContent.trim().slice(0, 40)
      });
    }
  });

  /* ----------------------------------------------------------
     15. MOBILE CALL BAR PULSE — CSS class toggle
     Fires at 3s, once more at 48s, then stops
  ---------------------------------------------------------- */
  (function initPulse() {
    var callBtn = $('.mobile-bar-call');
    if (!callBtn) return;

    function pulse() {
      callBtn.classList.add('pulse');
      callBtn.addEventListener('animationend', function onEnd() {
        callBtn.classList.remove('pulse');
        callBtn.removeEventListener('animationend', onEnd);
      }, { once: true });
    }

    setTimeout(function () {
      pulse();
      setTimeout(pulse, 45000);
    }, 3000);
  })();

})(); // end IIFE
