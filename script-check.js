
    "use strict";

    /* =====================================================
       HELPER
    ===================================================== */
    const $  = (selector, scope = document) => scope.querySelector(selector);
    const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

    function setActiveNavLink(activeLink) {
      $$(".nav-link").forEach((link) => {
        const active = link === activeLink;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }

    /* =====================================================
       TAHUN FOOTER
    ===================================================== */
    function initYear() {
      $("#year").textContent = new Date().getFullYear();
    }

    /* =====================================================
       TEMA GELAP / TERANG
    ===================================================== */
    function initTheme() {
      const toggle = $("#theme-toggle");
      const root = document.documentElement;
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

      function apply(theme) {
        root.setAttribute("data-theme", theme);
        toggle.textContent = theme === "dark" ? "â˜€ï¸" : "ðŸŒ™";
        try { localStorage.setItem("theme", theme); } catch (e) { /* abaikan */ }
      }

      let saved = null;
      try { saved = localStorage.getItem("theme"); } catch (e) { /* abaikan */ }

      apply(saved || (prefersDark ? "dark" : "light"));

      toggle.addEventListener("click", () => {
        apply(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
      });
    }

    /* =====================================================
       MENU MOBILE
    ===================================================== */
    function initMenu() {
      const button = $("#menu-toggle");
      const nav = $("#nav-links");

      function setOpen(open) {
        nav.classList.toggle("open", open);
        button.setAttribute("aria-expanded", String(open));
        button.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
        button.textContent = open ? "âœ•" : "â˜°";
      }

      button.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
      $$(".nav-link").forEach((link) => link.addEventListener("click", () => {
        setActiveNavLink(link);
        setOpen(false);
      }));
    }

    /* =====================================================
       SCROLL: NAVBAR, PROGRESS, TOMBOL ATAS, MENU AKTIF
    ===================================================== */
    function initScroll() {
      const navbar = $("#navbar");
      const progress = $("#scroll-progress");
      const toTop = $("#to-top");
      const links = $$(".nav-link");
      const sections = links.map((link) => $(link.getAttribute("href")));

      function onScroll() {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;

        navbar.classList.toggle("scrolled", y > 20);
        progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
        toTop.classList.toggle("show", y > 500);

        let current = sections[0];
        sections.forEach((section) => {
          if (section.offsetTop - 160 <= y) current = section;
        });
        setActiveNavLink(links.find((link) => link.getAttribute("href") === "#" + current.id));
      }

      window.addEventListener("scroll", onScroll, { passive: true });
      toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
      onScroll();
    }

    /* =====================================================
       TUMPUKAN FOTO BERGANTI OTOMATIS
    ===================================================== */
    function initPhotoStack() {
      const stack = $("#photo-stack");
      const slides = $$(".slide", stack);
      if (slides.length < 2) return;

      const INTERVAL = 3500;      // jeda antar foto (milidetik)
      let order = [...slides];    // order[0] = foto paling depan
      let timer = null;
      let busy = false;

      function render() {
        order.forEach((img, i) => (img.dataset.pos = Math.min(i, 3)));
      }

      function next() {
        if (busy) return;
        busy = true;

        const front = order[0];
        front.classList.add("leaving");

        setTimeout(() => {
          order.push(order.shift());      // foto depan pindah ke belakang
          front.classList.remove("leaving");
          render();
          setTimeout(() => (busy = false), 600);
        }, 500);
      }

      function prev() {
        if (busy) return;
        busy = true;
        order.unshift(order.pop());       // foto paling belakang maju ke depan
        render();
        setTimeout(() => (busy = false), 900);
      }

      function start() {
        stop();
        timer = setInterval(next, INTERVAL);
      }

      function stop() {
        clearInterval(timer);
      }

      render();
      start();

      // Geser ke kanan = foto sebelumnya, geser ke kiri = foto berikutnya
      let startX = null;
      let swiped = false;

      stack.addEventListener("pointerdown", (e) => { startX = e.clientX; swiped = false; });
      stack.addEventListener("pointerup", (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 40) {
          swiped = true;
          dx > 0 ? prev() : next();
          start();
        }
      });
      stack.addEventListener("pointercancel", () => (startX = null));

      stack.addEventListener("click", () => {
        if (swiped) { swiped = false; return; }
      });

      stack.addEventListener("pointerenter", stop);
      stack.addEventListener("pointerleave", start);
      document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    }

    /* =====================================================
       FOTO PROFIL: TAMPILAN PENUH SAAT DIKLIK / DISENTUH
    ===================================================== */
    function initProfileModal() {
      const modal = $("#profile-modal");
      const image = $("#profile-modal-image");
      const closeButton = $(".profile-modal-close", modal);
      const prevButton = $(".profile-modal-prev", modal);
      const nextButton = $(".profile-modal-next", modal);
      const stack = $("#photo-stack");
      const sources = $$(".slide", stack).map((slide) => slide.getAttribute("src"));
      let index = 0;
      let savedOverflow = "";

      function render() {
        image.src = sources[index];
        image.alt = `Foto profil Hamid Albar ${index + 1}`;
      }

      function open(src) {
        index = Math.max(0, sources.indexOf(src));
        render();
        savedOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        closeButton.focus();
      }

      function close() {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = savedOverflow;
      }

      function move(delta) {
        index = (index + delta + sources.length) % sources.length;
        render();
      }

      const logoImage = $(".logo-avatar");
      logoImage.addEventListener("click", (event) => {
        event.preventEvent = true;
        event.preventDefault();
        event.stopPropagation();
        open(logoImage.getAttribute("src"));
      });

      stack.addEventListener("click", (event) => {
        if (event.pointerType === "touch") return;
        const front = $$('.slide[data-pos="0"]', stack)[0];
        if (front) open(front.getAttribute("src"));
      });

      let touchStartX = null;
      stack.addEventListener("pointerdown", (event) => {
        touchStartX = event.pointerType === "touch" ? event.clientX : null;
      });
      stack.addEventListener("pointerup", (event) => {
        if (touchStartX === null) return;
        const dx = event.clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(dx) < 40) open(stack.querySelector('.slide[data-pos="0"]').getAttribute("src"));
      });

      closeButton.addEventListener("click", close);
      prevButton.addEventListener("click", () => move(-1));
      nextButton.addEventListener("click", () => move(1));
      modal.addEventListener("click", (event) => {
        if (event.target === modal) close();
      });
      document.addEventListener("keydown", (event) => {
        if (!modal.classList.contains("open")) return;
        if (event.key === "Escape") close();
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      });
    }

    /* =====================================================
       EFEK KETIK
    ===================================================== */
    function initTyping() {
      const el = $("#typing");
      const words = JSON.parse(el.dataset.words);
      let wordIndex = 0;
      let charIndex = 0;
      let deleting = false;

      function tick() {
        const word = words[wordIndex];
        charIndex += deleting ? -1 : 1;
        el.textContent = word.slice(0, charIndex);

        let delay = deleting ? 45 : 95;

        if (!deleting && charIndex === word.length) {
          deleting = true;
          delay = 1500;
        } else if (deleting && charIndex === 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          delay = 400;
        }

        setTimeout(tick, delay);
      }

      tick();
    }

    /* =====================================================
       PITA BERJALAN (MARQUEE): GANDAKAN ISI AGAR MULUS
    ===================================================== */
    function initMarquee() {
      const track = $("#marquee-track");
      track.innerHTML += track.innerHTML;
    }

    /* =====================================================
       CAHAYA MENGIKUTI MOUSE & CAHAYA DI DALAM KARTU
    ===================================================== */
    function initGlow() {
      const glow = $("#mouse-glow");

      window.addEventListener("pointermove", (e) => {
        glow.style.opacity = "1";
        glow.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }, { passive: true });

      document.addEventListener("pointerleave", () => (glow.style.opacity = "0"));
    }

    function initSpotlight() {
      $$(".card, .t-item, .stat, .info li, .contact-card").forEach((el) => {
        el.addEventListener("pointermove", (e) => {
          const rect = el.getBoundingClientRect();
          el.style.setProperty("--mx", e.clientX - rect.left + "px");
          el.style.setProperty("--my", e.clientY - rect.top + "px");
        });
      });
    }

    /* =====================================================
       ANIMASI MUNCUL, BAR KEAHLIAN, HITUNG ANGKA
    ===================================================== */
    function animateCounter(el) {
      const target = Number(el.dataset.target);
      const duration = 1400;
      const start = performance.now();

      function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1) requestAnimationFrame(step);
      }

      requestAnimationFrame(step);
    }

    function revealElement(el) {
      el.classList.add("visible");
      $$(".bar-fill", el).forEach((bar) => (bar.style.width = bar.dataset.level + "%"));
      $$(".counter", el).forEach(animateCounter);

      // Setelah animasi muncul selesai, hover pada kartu dibuat lebih cepat
      setTimeout(() => {
        el.style.transitionDelay = "";
        el.classList.add("done");
      }, 1400);
    }

    function initReveal() {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          revealElement(entry.target);
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.15 });

      $$(".reveal").forEach((el, i) => {
        el.style.transitionDelay = (i % 4) * 90 + "ms";
        observer.observe(el);
      });
    }

    /* =====================================================
       GALERI: SATU FRAME, GANTI OTOMATIS, BISA MAJU & MUNDUR
    ===================================================== */
    function initFrame() {
      const frame = $("#frame");
      const view = $("#frame-view");
      const track = $("#frame-track");
      const slides = $$(".f-slide", track);
      const dotsBox = $("#frame-dots");
      const count = $("#frame-count");
      const INTERVAL = 4000;      // jeda ganti foto otomatis (milidetik)
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let index = 0;
      let timer = null;
      let paused = false;

      slides.forEach((slide, i) => {
        const img = $("img", slide);
        const fail = () => slide.classList.add("no-img");
        img.addEventListener("error", fail);
        if (img.complete && img.naturalWidth === 0) fail();

        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "dot";
        dot.setAttribute("aria-label", "Foto " + (i + 1));
        dot.addEventListener("click", () => go(i));
        dotsBox.appendChild(dot);
      });

      function go(i) {
        index = (i + slides.length) % slides.length;
        track.style.transform = `translateX(-${index * 100}%)`;
        $$(".dot", dotsBox).forEach((d, k) => d.classList.toggle("active", k === index));
        count.textContent = `${index + 1} / ${slides.length}`;
        start();                  // setiap pindah foto, hitung mundur diulang dari awal
      }

      // Ganti foto otomatis (berhenti saat disentuh/di-hover atau tab tidak aktif)
      function stop() {
        clearInterval(timer);
        timer = null;
      }

      function start() {
        stop();
        if (reduceMotion || paused || document.hidden || slides.length < 2) return;
        timer = setInterval(() => go(index + 1), INTERVAL);
      }

      frame.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      });

      // Geser ke kanan = foto sebelumnya, geser ke kiri = foto berikutnya
      let startX = null;
      view.addEventListener("pointerdown", (e) => { startX = e.clientX; });
      view.addEventListener("pointerup", (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));   // geser
        else go(index + 1);                                      // klik = foto berikutnya
      });
      view.addEventListener("pointercancel", () => (startX = null));

      frame.addEventListener("pointerenter", () => { paused = true; stop(); });
      frame.addEventListener("pointerleave", () => { paused = false; start(); });
      document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

      go(0);
    }

    /* =====================================================
       CETAK / SIMPAN SEBAGAI PDF
    ===================================================== */
    function initPrint() {
      function prepareAndPrint() {
        // Tampilkan semua elemen dan isi bar/angka sebelum dicetak
        $$(".reveal").forEach((el) => el.classList.add("visible"));
        $$(".bar-fill").forEach((bar) => (bar.style.width = bar.dataset.level + "%"));
        $$(".counter").forEach((counter) => (counter.textContent = counter.dataset.target));
        window.print();
      }

      $$("[data-print]").forEach((button) => button.addEventListener("click", prepareAndPrint));
    }

    /* =====================================================
       JALANKAN SEMUA
    ===================================================== */
    initYear();
    initTheme();
    initMenu();
    initScroll();
    initPhotoStack();
    initTyping();
    initMarquee();
    initGlow();
    initSpotlight();
    initFrame();
    initProfileModal();
    initReveal();
    initPrint();
  