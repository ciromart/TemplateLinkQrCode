(function () {
  "use strict";

  let prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // id of the one-time auto-dismiss timer scheduled on page load, so it can be
  // cancelled if the intro gets shown again later (e.g. by the demo replay)
  let introDismissTimerId = null;

  /* ============ SCROLL PROGRESS BAR ============ */
  function setupScrollProgress() {
    const bar = document.getElementById("scrollProgress");
    if (!bar) return;
    let ticking = false;
    function update() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = pct + "%";
      ticking = false;
    }
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
    update();
  }

  /* ============ STARFIELD ============ */
  function buildStars() {
    const container = document.getElementById("stars-bg");
    const count = window.innerWidth < 600 ? 50 : 90;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const s = document.createElement("div");
      s.className = "star";
      const size = Math.random() * 2 + 1;
      s.style.width = size + "px";
      s.style.height = size + "px";
      s.style.left = Math.random() * 100 + "%";
      s.style.top = Math.random() * 100 + "%";
      s.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
      s.style.animationDuration = (2 + Math.random() * 3).toFixed(2) + "s";
      frag.appendChild(s);
    }
    container.appendChild(frag);
  }

  /* ============ PLANE ALONG FLIGHT PATH (+ synced path draw) ============ */
  function animatePlane() {
    const path = document.getElementById("flightPath");
    const plane = document.getElementById("planeIcon");
    if (!path || !plane) return;

    const totalLength = path.getTotalLength();
    path.style.strokeDasharray = totalLength;
    path.style.strokeDashoffset = totalLength;

    if (prefersReducedMotion) {
      // jump straight to the final, readable state instead of animating
      path.style.strokeDashoffset = 0;
      const end = path.getPointAtLength(totalLength);
      const mapWrap = plane.closest(".map-wrap");
      const scaleX = mapWrap.clientWidth / 600;
      const scaleY = mapWrap.clientHeight / 300;
      plane.style.opacity = "1";
      plane.style.left = end.x * scaleX + "px";
      plane.style.top = end.y * scaleY + "px";
      plane.style.transform = "translate(-50%,-50%)";
      return;
    }

    const duration = 3400; // ms
    const delay = 400;
    const startTime = performance.now() + delay;

    // ease close to the CSS cubic-bezier(.45,.05,.25,1)
    function ease(t) {
      return t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function frame(now) {
      const elapsed = now - startTime;
      if (elapsed < 0) {
        requestAnimationFrame(frame);
        return;
      }
      const t = Math.min(elapsed / duration, 1);
      const et = ease(t);
      const len = et * totalLength;

      path.style.strokeDashoffset = totalLength - len;

      const point = path.getPointAtLength(len);
      const aheadLen = Math.min(len + 2, totalLength);
      const ahead = path.getPointAtLength(aheadLen);
      const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * (180 / Math.PI);

      const mapWrap = plane.closest(".map-wrap");
      const scaleX = mapWrap.clientWidth / 600;
      const scaleY = mapWrap.clientHeight / 300;

      plane.style.opacity = "1";
      plane.style.left = point.x * scaleX + "px";
      plane.style.top = point.y * scaleY + "px";
      plane.style.transform = "translate(-50%,-50%) rotate(" + angle + "deg)";

      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ============ INTRO DISMISS ============ */
  function setupIntroDismiss() {
    const intro = document.getElementById("intro-scene");
    const skipBtn = document.getElementById("skipIntro");

    function hideIntro() {
      intro.classList.add("hide");
      document.body.style.overflow = "";
      setTimeout(() => {
        intro.style.display = "none";
      }, 1200);
    }

    document.body.style.overflow = "hidden";

    skipBtn.addEventListener("click", () => {
      clearTimeout(introDismissTimerId);
      hideIntro();
    });

    if (prefersReducedMotion) {
      // don't force a multi-second animated intro on people who asked for less motion
      introDismissTimerId = setTimeout(hideIntro, 500);
      return;
    }

    // auto-dismiss once the flight + caption finish
    introDismissTimerId = setTimeout(hideIntro, 5400);
  }

  /* ============ SCROLL REVEAL ============ */
  function setupReveal() {
    const items = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    items.forEach((el) => observer.observe(el));
  }

  /* ============ GIFT BOX + CONFETTI ============ */
  function spawnConfetti() {
    if (prefersReducedMotion) return;
    const colors = ["#f3c969", "#ff8fb1", "#8ec9ff", "#ffe3a3", "#ffffff"];
    // a single burst (not two overlapping ones) keeps the number of pieces
    // animating at once lower, which matters on less powerful phones
    const piecesCount = window.innerWidth < 600 ? 70 : 130;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < piecesCount; i++) {
      const piece = document.createElement("div");
      piece.className = "confetti-piece";
      const size = Math.random() * 7 + 5;
      piece.style.width = size + "px";
      piece.style.height = size * (Math.random() * 0.6 + 0.6) + "px";
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      const duration = Math.random() * 2 + 2.6;
      piece.style.animationDuration = duration + "s";
      piece.style.animationDelay = Math.random() * 0.4 + "s";
      piece.addEventListener("animationend", () => piece.remove());
      frag.appendChild(piece);
    }
    document.body.appendChild(frag);
  }

  function setupGiftbox() {
    const wrap = document.getElementById("giftboxWrap");
    const contents = document.getElementById("gift-contents");
    if (!wrap || !contents) return;

    function openGift() {
      if (wrap.classList.contains("opened")) return;
      wrap.classList.add("opened");
      wrap.setAttribute("aria-expanded", "true");
      contents.classList.add("show");
      document.querySelectorAll(".locked").forEach((el) => el.classList.remove("locked"));
      spawnConfetti();
      contents.querySelectorAll(".reveal, .section-title, .section-pretitle, .section-text").forEach((el) => {
        el.classList.add("in-view");
      });
      setTimeout(
        () => {
          contents.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
        },
        prefersReducedMotion ? 0 : 300
      );
    }

    wrap.addEventListener("click", openGift);
    wrap.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        openGift();
      }
    });
  }

  /* ============ COUNTDOWN ============ */
  function setupCountdown() {
    const target = new Date("2027-06-15T10:00:00+02:00").getTime();
    const dEl = document.getElementById("cd-days");
    const hEl = document.getElementById("cd-hours");
    const mEl = document.getElementById("cd-mins");
    const sEl = document.getElementById("cd-secs");
    if (!dEl) return;

    function pad(n) {
      return String(n).padStart(2, "0");
    }

    function tick() {
      const now = Date.now();
      let diff = Math.max(target - now, 0);
      const days = Math.floor(diff / 86400000);
      diff -= days * 86400000;
      const hours = Math.floor(diff / 3600000);
      diff -= hours * 3600000;
      const mins = Math.floor(diff / 60000);
      diff -= mins * 60000;
      const secs = Math.floor(diff / 1000);

      dEl.textContent = pad(days);
      hEl.textContent = pad(hours);
      mEl.textContent = pad(mins);
      sEl.textContent = pad(secs);
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ============ AUTOPLAY DEMO ============ */
  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function scrollToEl(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  }

  async function runDemo() {
    const intro = document.getElementById("intro-scene");
    const plane = document.getElementById("planeIcon");

    // the demo is an explicit, deliberate showcase for recording: always play
    // the full animated experience, even if the device has "reduce motion" on
    const originalReducedMotion = prefersReducedMotion;
    prefersReducedMotion = false;

    window.scrollTo({ top: 0, behavior: "auto" });

    // cancel any still-pending auto-dismiss timer from the initial page load,
    // so it can't fire mid-replay and cut the intro short
    clearTimeout(introDismissTimerId);

    // replay the intro flight scene from the very start
    if (intro) {
      intro.classList.remove("hide");
      intro.style.display = "";
      document.body.style.overflow = "hidden";
    }
    if (plane) {
      plane.style.opacity = "0";
      plane.style.left = "0";
      plane.style.top = "0";
      plane.style.transform = "";
    }
    await wait(50);
    animatePlane();
    await wait(prefersReducedMotion ? 500 : 5400);

    if (intro) {
      intro.classList.add("hide");
      document.body.style.overflow = "";
      setTimeout(() => {
        intro.style.display = "none";
      }, 1200);
    }
    await wait(300);

    scrollToEl(document.getElementById("story"));
    await wait(3000);

    scrollToEl(document.getElementById("gift"));
    await wait(1600);

    const giftbox = document.getElementById("giftboxWrap");
    if (giftbox && !giftbox.classList.contains("opened")) {
      giftbox.click();
    }
    await wait(3200);

    scrollToEl(document.querySelector(".flight-card"));
    await wait(2400);

    scrollToEl(document.getElementById("countdown"));
    await wait(2600);

    scrollToEl(document.getElementById("final"));
    await wait(3000);

    prefersReducedMotion = originalReducedMotion;
  }

  function setupDemoButton() {
    const btn = document.getElementById("demoBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      btn.classList.add("hidden");
      setTimeout(runDemo, 2000);
    });
  }

  /* ============ PWA SERVICE WORKER ============ */
  function setupServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {
        // installability/offline support is a progressive enhancement; ignore failures
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    setupScrollProgress();
    buildStars();
    animatePlane();
    setupIntroDismiss();
    setupReveal();
    setupGiftbox();
    setupCountdown();
    setupDemoButton();
    setupServiceWorker();
  });
})();
