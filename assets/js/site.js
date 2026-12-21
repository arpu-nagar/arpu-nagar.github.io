(function () {
  document.documentElement.classList.add("js");
  var STORAGE_KEY = "an-sound";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var audioCtx = null;
  var soundEnabled = true;

  try {
    var stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "off") soundEnabled = false;
    if (stored === "on") soundEnabled = true;
  } catch (error) {
    soundEnabled = true;
  }

  function persistSound() {
    try {
      window.localStorage.setItem(STORAGE_KEY, soundEnabled ? "on" : "off");
    } catch (error) {
      /* private mode */
    }
  }

  function syncToggle() {
    var button = document.querySelector("[data-sound-toggle]");
    if (!button) return;
    button.setAttribute("aria-pressed", soundEnabled ? "true" : "false");
    button.setAttribute("aria-label", soundEnabled ? "Mute click sound" : "Unmute click sound");
    button.setAttribute("title", soundEnabled ? "Mute click sound" : "Unmute click sound");
    var onIcon = button.querySelector(".icon-sound-on");
    var offIcon = button.querySelector(".icon-sound-off");
    if (onIcon) onIcon.toggleAttribute("hidden", !soundEnabled);
    if (offIcon) offIcon.toggleAttribute("hidden", soundEnabled);
  }

  function ensureAudio() {
    if (!audioCtx) {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playClick() {
    if (!soundEnabled) return;
    var ctx = ensureAudio();
    if (!ctx) return;

    var duration = 0.02;
    var length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i += 1) {
      var t = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 22);
    }

    var source = ctx.createBufferSource();
    source.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1850;
    filter.Q.value = 1.15;
    var gain = ctx.createGain();
    var now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.038, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.005);

    if (typeof navigator.vibrate === "function") {
      navigator.vibrate(8);
    }
  }

  function tactile(event) {
    var target = event.target.closest("a, button, summary, [data-sound-toggle], .copy-btn");
    if (!target) return;
    playClick();
  }

  function setupSound() {
    syncToggle();
    persistSound();
    var unlock = function () {
      ensureAudio();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });

    document.addEventListener("click", tactile, true);

    var toggle = document.querySelector("[data-sound-toggle]");
    if (toggle) {
      toggle.addEventListener("click", function (event) {
        event.preventDefault();
        soundEnabled = !soundEnabled;
        persistSound();
        syncToggle();
      });
    }
  }

  function setupReveal() {
    var nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      nodes.forEach(function (node) {
        node.classList.add("is-visible");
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
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    nodes.forEach(function (node) {
      var rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        node.classList.add("is-visible");
      } else {
        observer.observe(node);
      }
    });
  }

  function setupNotes() {
    document.querySelectorAll("details.tech-note").forEach(function (details) {
      var summary = details.querySelector("summary");
      var body = details.querySelector(".tech-note-body");
      if (!summary || !body) return;

      summary.addEventListener("click", function (event) {
        if (reduceMotion) return;
        event.preventDefault();
        if (details.open) {
          details.classList.add("is-collapsing");
          window.setTimeout(function () {
            details.open = false;
            details.classList.remove("is-collapsing");
          }, 280);
        } else {
          details.open = true;
        }
      });
    });
  }

  function setupMenu() {
    var header = document.querySelector(".site-header");
    var toggle = document.querySelector("[data-menu-toggle]");
    var drawer = document.getElementById("mobile-nav");
    if (!header || !toggle || !drawer) return;

    var mobileQuery = window.matchMedia("(max-width: 720px)");

    function isOpen() {
      return toggle.getAttribute("aria-expanded") === "true";
    }

    function setOpen(open) {
      header.classList.toggle("is-nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      drawer.hidden = !open;
    }

    function closeMenu() {
      if (!isOpen()) return;
      setOpen(false);
    }

    toggle.addEventListener("click", function () {
      setOpen(!isOpen());
    });

    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        closeMenu();
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || !isOpen()) return;
      closeMenu();
      toggle.focus();
    });

    document.addEventListener("pointerdown", function (event) {
      if (!isOpen()) return;
      if (header.contains(event.target)) return;
      closeMenu();
    });

    function syncForViewport() {
      if (!mobileQuery.matches) closeMenu();
    }

    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", syncForViewport);
    } else if (typeof mobileQuery.addListener === "function") {
      mobileQuery.addListener(syncForViewport);
    }

    setOpen(false);
  }

  function setupCopy() {
    document.querySelectorAll("[data-copy-target]").forEach(function (button) {
      button.addEventListener("click", function () {
        var target = document.getElementById(button.getAttribute("data-copy-target"));
        if (!target) return;
        var text = target.textContent.trim();
        var done = function () {
          button.classList.add("is-copied");
          button.textContent = "Copied";
          window.setTimeout(function () {
            button.classList.remove("is-copied");
            button.textContent = button.getAttribute("data-label") || "Copy";
          }, 1600);
        };
        button.setAttribute("data-label", button.textContent);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () {
            fallbackCopy(text);
            done();
          });
        } else {
          fallbackCopy(text);
          done();
        }
      });
    });
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "absolute";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
    } catch (error) {
      /* ignore */
    }
    document.body.removeChild(area);
  }

  setupSound();
  setupMenu();
  setupReveal();
  setupNotes();
  setupCopy();
})();
