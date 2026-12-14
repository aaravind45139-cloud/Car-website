/* ==========================================================================
   NOCTIS — Main Application Script
   Plain vanilla JS: pinned canvas scrollytelling, preloader, HUD,
   statement reveal, dismantle callouts, lineup accordion, grain & cursor.
   ========================================================================== */

(() => {
  "use strict";

  const CFG = window.NOCTIS_CONFIG;
  if (!CFG) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasFinePointer = window.matchMedia("(pointer: fine)").matches && !prefersReducedMotion;

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  const padNum = (n, digits) => String(n).padStart(digits, "0");

  /* ------------------------------------------------------------------------
     1. DOM References
     ------------------------------------------------------------------------ */
  const preloaderEl = document.getElementById("preloader");
  const preloaderLine = document.getElementById("preloader-line");
  const preloaderCount = document.getElementById("preloader-count");

  const navEl = document.getElementById("site-nav");
  const grainCanvas = document.getElementById("film-grain");
  const cursorEl = document.getElementById("cursor");

  const heroWrapper = document.getElementById("hero");
  const heroCanvas = document.getElementById("hero-canvas");
  const heroProgress = document.getElementById("hero-progress");
  const heroChapters = Array.from(document.querySelectorAll(".hero-chapter"));
  const hudChapterNum = document.getElementById("hud-chapter-num");
  const hudSpeed = document.getElementById("hud-speed");
  const hudDistance = document.getElementById("hud-distance");

  const statementSection = document.getElementById("statement");
  const statementText = document.getElementById("statement-text");

  const dismantleWrapper = document.getElementById("dismantle");
  const dismantleCanvas = document.getElementById("dismantle-canvas");
  const dismantleProgress = document.getElementById("dismantle-progress");
  const dismantleCalloutsEl = document.getElementById("dismantle-callouts");
  const dismantleSvg = document.getElementById("dismantle-svg");

  const lineupSection = document.getElementById("lineup");
  const lineupAccordion = document.getElementById("lineup-accordion");

  const reserveModal = document.getElementById("reserve-modal");
  const openReserveBtn = document.getElementById("open-reserve-btn");
  const closeReserveBtn = document.getElementById("close-reserve-btn");
  const reserveForm = document.getElementById("reserve-form");
  const reserveModelSelect = document.getElementById("reserve-model");
  const reserveFinishInput = document.getElementById("reserve-finish");
  const reserveStatus = document.getElementById("reserve-status");

  /* ------------------------------------------------------------------------
     2. Wrapper Heights from config.js
     ------------------------------------------------------------------------ */
  if (!prefersReducedMotion) {
    heroWrapper.style.height = `${CFG.sequences.hero.scrollHeightVh}vh`;
    dismantleWrapper.style.height = `${CFG.sequences.dismantle.scrollHeightVh}vh`;
  }

  /* ------------------------------------------------------------------------
     3. Statement Word Spans Setup
     ------------------------------------------------------------------------ */
  let statementWords = [];
  if (statementText) {
    const rawWords = statementText.textContent.trim().split(/\s+/);
    statementText.textContent = "";
    rawWords.forEach((word, idx) => {
      const span = document.createElement("span");
      span.className = "statement-word";
      span.textContent = word;
      if (prefersReducedMotion) span.style.opacity = "1";
      statementText.appendChild(span);
      if (idx < rawWords.length - 1) {
        statementText.appendChild(document.createTextNode(" "));
      }
      statementWords.push(span);
    });
  }

  /* ------------------------------------------------------------------------
     4. Lineup Accordion Setup (from config.js)
     ------------------------------------------------------------------------ */
  const selectedFinishes = new Map();
  let openSlideIndex = 0;
  let hoverDebounceTimer = null;

  function renderLineup() {
    if (!lineupAccordion) return;
    lineupAccordion.innerHTML = "";

    CFG.lineup.forEach((car, index) => {
      const isOpen = index === 0;
      selectedFinishes.set(car.id, car.swatches[0].name);

      const slide = document.createElement("div");
      slide.className = `lineup-slide${isOpen ? " is-open" : ""}`;
      slide.setAttribute("role", "button");
      slide.setAttribute("tabindex", "0");
      slide.setAttribute("aria-expanded", String(isOpen));
      slide.setAttribute("aria-label", `${car.num} NOCTIS ${car.name} — ${car.tagline}`);
      slide.dataset.index = String(index);
      slide.dataset.modelId = car.id;
      slide.dataset.cursor = isOpen ? "CONFIGURE" : "OPEN";

      // Floor baseline
      const floor = document.createElement("div");
      floor.className = "slide-floor";
      floor.setAttribute("aria-hidden", "true");
      slide.appendChild(floor);

      // Closed cropped light-bar image
      const imgClosed = document.createElement("img");
      imgClosed.className = "slide-img-closed";
      imgClosed.src = car.image;
      imgClosed.alt = "";
      imgClosed.loading = "lazy";
      imgClosed.decoding = "async";
      imgClosed.setAttribute("aria-hidden", "true");
      slide.appendChild(imgClosed);

      // Open full side-profile image aligned to 72% floor
      const imgOpen = document.createElement("img");
      imgOpen.className = "slide-img-open";
      imgOpen.src = car.image;
      imgOpen.alt = car.alt;
      imgOpen.loading = "lazy";
      imgOpen.decoding = "async";
      slide.appendChild(imgOpen);

      // Closed meta (top number + vertical model name)
      const closedMeta = document.createElement("div");
      closedMeta.className = "slide-closed-meta";
      closedMeta.innerHTML = `
        <span class="slide-num mono">${car.num}</span>
        <span class="slide-vertical-name mono">${car.name}</span>
      `;
      slide.appendChild(closedMeta);

      // Open content
      const openContent = document.createElement("div");
      openContent.className = "slide-open-content";

      const specsHtml = car.specs
        .map(
          (s) => `
          <div class="slide-spec-item">
            <span class="slide-spec-label mono">${s.label}</span>
            <span class="slide-spec-value mono">${s.value}</span>
          </div>`
        )
        .join("");

      const swatchesHtml = car.swatches
        .map(
          (sw, sIdx) => `
          <button
            type="button"
            class="swatch-btn${sIdx === 0 ? " is-active" : ""}"
            style="background-color: ${sw.hex};"
            aria-label="Select ${sw.name} finish for ${car.name}"
            aria-pressed="${sIdx === 0 ? "true" : "false"}"
            data-swatch-name="${sw.name}"
            data-cursor="VIEW"
          ></button>`
        )
        .join("");

      openContent.innerHTML = `
        <div class="slide-open-top">
          <h3 class="display-title slide-model-name">${car.name}</h3>
          <span class="slide-open-num mono">${car.num}</span>
        </div>
        <div class="slide-open-bottom">
          <div class="slide-reveal-line">
            <p class="slide-tagline slide-reveal-inner">${car.tagline}</p>
          </div>
          <div class="slide-reveal-line">
            <div class="slide-specs-row slide-reveal-inner">${specsHtml}</div>
          </div>
          <div class="slide-reveal-line">
            <div class="slide-controls-row slide-reveal-inner">
              <div class="slide-swatches" role="group" aria-label="${car.name} exterior finishes">
                ${swatchesHtml}
                <span class="swatch-active-name mono">${car.swatches[0].name}</span>
              </div>
              <a
                href="#reserve"
                class="slide-configure-link mono"
                data-configure-model="${car.name}"
                data-configure-id="${car.id}"
                data-cursor="CONFIGURE"
              >Configure →</a>
            </div>
          </div>
        </div>
      `;

      slide.appendChild(openContent);
      lineupAccordion.appendChild(slide);
    });
  }

  function setOpenSlide(nextIndex) {
    const slides = Array.from(lineupAccordion.querySelectorAll(".lineup-slide"));
    if (!slides.length) return;
    const clamped = clamp(nextIndex, 0, slides.length - 1);
    if (clamped === openSlideIndex && slides[clamped].classList.contains("is-open")) return;

    openSlideIndex = clamped;
    slides.forEach((slide, idx) => {
      const open = idx === clamped;
      slide.classList.toggle("is-open", open);
      slide.setAttribute("aria-expanded", String(open));
      slide.dataset.cursor = open ? "CONFIGURE" : "OPEN";
    });
  }

  renderLineup();

  if (lineupAccordion) {
    const slides = () => Array.from(lineupAccordion.querySelectorAll(".lineup-slide"));

    lineupAccordion.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || window.innerWidth < CFG.mobileBreakpoint) return;
      const slide = e.target.closest(".lineup-slide");
      if (!slide) return;
      const idx = Number(slide.dataset.index);
      clearTimeout(hoverDebounceTimer);
      hoverDebounceTimer = setTimeout(() => setOpenSlide(idx), 80);
    }, true);

    lineupAccordion.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(hoverDebounceTimer);
    });

    lineupAccordion.addEventListener("click", (e) => {
      const swatchBtn = e.target.closest(".swatch-btn");
      if (swatchBtn) {
        e.stopPropagation();
        const slide = swatchBtn.closest(".lineup-slide");
        const modelId = slide.dataset.modelId;
        const finishName = swatchBtn.dataset.swatchName;
        selectedFinishes.set(modelId, finishName);

        slide.querySelectorAll(".swatch-btn").forEach((b) => {
          const active = b === swatchBtn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        const nameLabel = slide.querySelector(".swatch-active-name");
        if (nameLabel) nameLabel.textContent = finishName;
        return;
      }

      const configLink = e.target.closest(".slide-configure-link");
      if (configLink) {
        e.preventDefault();
        e.stopPropagation();
        const modelName = configLink.dataset.configureModel;
        const modelId = configLink.dataset.configureId;
        openReserveModal(modelName, selectedFinishes.get(modelId));
        return;
      }

      const slide = e.target.closest(".lineup-slide");
      if (slide) {
        const idx = Number(slide.dataset.index);
        setOpenSlide(idx);
      }
    });

    lineupAccordion.addEventListener("keydown", (e) => {
      const slide = e.target.closest(".lineup-slide");
      if (!slide) return;
      const all = slides();
      const idx = Number(slide.dataset.index);

      if ((e.key === "Enter" || e.key === " ") && e.target === slide) {
        e.preventDefault();
        setOpenSlide(idx);
        return;
      }

      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const next = (idx + 1) % all.length;
        setOpenSlide(next);
        all[next].focus();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const prev = (idx - 1 + all.length) % all.length;
        setOpenSlide(prev);
        all[prev].focus();
      }
    });
  }

  // Footer model jump links open the matching lineup slide
  document.querySelectorAll("[data-model-jump]").forEach((link) => {
    link.addEventListener("click", () => {
      const id = link.dataset.modelJump;
      const idx = CFG.lineup.findIndex((c) => c.id === id);
      if (idx >= 0) setOpenSlide(idx);
    });
  });

  /* ------------------------------------------------------------------------
     5. Reservation Modal
     ------------------------------------------------------------------------ */
  function openReserveModal(modelName, finishName) {
    if (!reserveModal) return;
    if (modelName && reserveModelSelect) {
      reserveModelSelect.value = modelName;
    }
    if (reserveFinishInput) {
      if (finishName) {
        reserveFinishInput.value = finishName;
      } else {
        const matched = CFG.lineup.find((c) => c.name === reserveModelSelect.value);
        reserveFinishInput.value = matched ? selectedFinishes.get(matched.id) || matched.swatches[0].name : "Matte Graphite";
      }
    }
    if (reserveStatus) reserveStatus.textContent = "";
    reserveModal.hidden = false;
    document.body.style.overflow = "hidden";
    closeReserveBtn?.focus();
  }

  function closeReserveModal() {
    if (!reserveModal) return;
    reserveModal.hidden = true;
    document.body.style.overflow = "";
    openReserveBtn?.focus();
  }

  openReserveBtn?.addEventListener("click", () => {
    const activeCar = CFG.lineup[openSlideIndex] || CFG.lineup[0];
    openReserveModal(activeCar.name, selectedFinishes.get(activeCar.id));
  });

  closeReserveBtn?.addEventListener("click", closeReserveModal);

  reserveModal?.addEventListener("click", (e) => {
    if (e.target === reserveModal) closeReserveModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && reserveModal && !reserveModal.hidden) {
      closeReserveModal();
    }
  });

  reserveModelSelect?.addEventListener("change", () => {
    const matched = CFG.lineup.find((c) => c.name === reserveModelSelect.value);
    if (matched && reserveFinishInput) {
      reserveFinishInput.value = selectedFinishes.get(matched.id) || matched.swatches[0].name;
    }
  });

  reserveForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const model = reserveModelSelect.value;
    const finish = reserveFinishInput.value;
    if (reserveStatus) {
      reserveStatus.textContent = `ALLOCATION LOGGED — NOCTIS ${model} (${finish.toUpperCase()}). STUDIO CONCIERGE WILL RESPOND.`;
    }
  });

  /* ------------------------------------------------------------------------
     6. IntersectionObservers for Line Reveals & Lineup Entrance
     ------------------------------------------------------------------------ */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          if (entry.target === lineupSection) {
            setTimeout(() => lineupSection.classList.add("is-settled"), 950);
          }
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16 }
  );

  document.querySelectorAll(".reveal-lines").forEach((el) => revealObserver.observe(el));
  if (lineupSection) revealObserver.observe(lineupSection);

  /* ------------------------------------------------------------------------
     7. Dismantle Callout Nodes & Dynamic Coordinate Projection
     ------------------------------------------------------------------------ */
  const calloutNodes = [];

  function initCallouts() {
    if (!dismantleCalloutsEl || !dismantleSvg) return;

    CFG.dismantleCallouts.forEach((c) => {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("class", "callout-svg-line");
      dismantleSvg.appendChild(line);

      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("class", "callout-svg-dot");
      dot.setAttribute("r", "2.5");
      dismantleSvg.appendChild(dot);

      const item = document.createElement("div");
      item.className = `callout-item${c.align === "right" ? " callout-item--right" : ""}`;
      item.innerHTML = `
        <span class="callout-label mono">${c.label}</span>
        <p class="callout-detail">${c.detail}</p>
      `;
      dismantleCalloutsEl.appendChild(item);

      calloutNodes.push({ config: c, line, dot, item });
    });
  }

  initCallouts();

  let lastDrawRectKey = "";
  function positionCallouts(drawRect, stageW, stageH) {
    if (!drawRect || prefersReducedMotion) return;
    const key = `${Math.round(drawRect.x)},${Math.round(drawRect.y)},${Math.round(drawRect.w)},${Math.round(drawRect.h)},${stageW},${stageH}`;
    if (key === lastDrawRectKey) return;
    lastDrawRectKey = key;

    const padX = Math.max(20, stageW * 0.03);
    const padY = Math.max(24, stageH * 0.06);
    const labelReserve = Math.min(220, stageW * 0.42);

    calloutNodes.forEach(({ config: c, line, dot, item }) => {
      const x1 = clamp(drawRect.x + (c.x / 100) * drawRect.w, padX, stageW - padX);
      const y1 = clamp(drawRect.y + (c.y / 100) * drawRect.h, padY, stageH - padY);
      const minX2 = c.align === "right" ? padX + labelReserve : padX;
      const maxX2 = c.align === "right" ? stageW - padX : stageW - padX - labelReserve;
      const x2 = clamp(drawRect.x + (c.lineToX / 100) * drawRect.w, minX2, Math.max(minX2, maxX2));
      const y2 = clamp(drawRect.y + (c.lineToY / 100) * drawRect.h, padY, stageH - padY - 48);

      dot.setAttribute("cx", x1.toFixed(1));
      dot.setAttribute("cy", y1.toFixed(1));
      line.setAttribute("x1", x1.toFixed(1));
      line.setAttribute("y1", y1.toFixed(1));
      line.setAttribute("x2", x2.toFixed(1));
      line.setAttribute("y2", y2.toFixed(1));

      item.style.left = `${x2.toFixed(1)}px`;
      item.style.top = `${y2.toFixed(1)}px`;
    });
  }

  /* ------------------------------------------------------------------------
     8. Canvas Frame Sequence Loader & Renderer
     ------------------------------------------------------------------------ */
  function createSequenceController(seqConfig, canvas) {
    const ctx = canvas.getContext("2d", { alpha: false });
    const count = seqConfig.frameCount;
    const frames = new Array(count).fill(null);
    const ready = new Array(count).fill(false);

    let activeMobile = window.innerWidth < CFG.mobileBreakpoint;
    let currentFloat = 0;
    let targetIndex = 0;
    let lastDrawnIndex = -1;
    let lastDrawRect = null;
    let cssW = 0;
    let cssH = 0;

    function getUrl(idx) {
      const base = activeMobile ? seqConfig.mobilePath : seqConfig.desktopPath;
      return `${base}${padNum(idx + 1, seqConfig.padDigits)}${seqConfig.ext}`;
    }

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDrawnIndex = -1; // Force redraw on resize
    }

    function findNearestReady(idx) {
      if (ready[idx]) return idx;
      for (let offset = 1; offset < count; offset++) {
        if (idx - offset >= 0 && ready[idx - offset]) return idx - offset;
        if (idx + offset < count && ready[idx + offset]) return idx + offset;
      }
      return -1;
    }

    function computeDrawRect(imgW, imgH) {
      const isPortrait = cssH > cssW;
      const scale = isPortrait
        ? Math.min(cssW / imgW, cssH / imgH) // contain-fit on portrait
        : Math.max(cssW / imgW, cssH / imgH); // cover-fit on landscape
      const w = imgW * scale;
      const h = imgH * scale;
      const x = (cssW - w) * 0.5;
      const y = (cssH - h) * 0.5;
      return { x, y, w, h };
    }

    function drawFrame(idx, force = false) {
      const nearest = findNearestReady(idx);
      if (nearest === -1) return false;
      if (!force && nearest === lastDrawnIndex) return false;

      const img = frames[nearest];
      if (!img || !img.naturalWidth) return false;

      if (!cssW || !cssH) resizeCanvas();

      ctx.fillStyle = "#07080A";
      ctx.fillRect(0, 0, cssW, cssH);

      const rect = computeDrawRect(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);

      lastDrawnIndex = nearest;
      lastDrawRect = rect;
      return true;
    }

    function loadFrame(idx) {
      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src = getUrl(idx);

        const done = () => {
          frames[idx] = img;
          ready[idx] = true;
          if (idx === Math.round(currentFloat) || lastDrawnIndex === -1) {
            drawFrame(Math.round(currentFloat), true);
          }
          resolve();
        };

        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(done).catch(done);
          } else {
            done();
          }
        };
        img.onerror = () => resolve();
      });
    }

    async function loadRange(startIdx, endIdx, concurrency = 6, onProgress = null) {
      const end = Math.min(endIdx, count);
      let cursor = startIdx;
      let finished = 0;
      const total = Math.max(1, end - startIdx);

      async function worker() {
        while (cursor < end) {
          const idx = cursor++;
          await loadFrame(idx);
          finished++;
          if (onProgress) onProgress(finished, total);
        }
      }

      const workers = Array.from({ length: Math.min(concurrency, total) }, () => worker());
      await Promise.all(workers);
    }

    function handleBreakpointChange() {
      const nextMobile = window.innerWidth < CFG.mobileBreakpoint;
      if (nextMobile !== activeMobile) {
        activeMobile = nextMobile;
        ready.fill(false);
        lastDrawnIndex = -1;
        loadRange(0, count, 6);
      }
    }

    return {
      resizeCanvas,
      handleBreakpointChange,
      loadRange,
      drawFrame,
      setTarget(progress) {
        targetIndex = Math.round(clamp(progress, 0, 1) * (count - 1));
      },
      tick() {
        const diff = targetIndex - currentFloat;
        if (Math.abs(diff) < 0.01) {
          currentFloat = targetIndex;
        } else {
          currentFloat += diff * CFG.frameSmoothing;
        }
        const rounded = Math.round(currentFloat);
        if (rounded !== lastDrawnIndex) {
          drawFrame(rounded, false);
        }
      },
      getDrawRect() {
        return lastDrawRect;
      },
      getDimensions() {
        return { w: cssW, h: cssH };
      },
    };
  }

  /* ------------------------------------------------------------------------
     9. Preloader & Sequential Background Asset Loading
     ------------------------------------------------------------------------ */
  const heroSeq = !prefersReducedMotion
    ? createSequenceController(CFG.sequences.hero, heroCanvas)
    : null;
  const dismantleSeq = !prefersReducedMotion
    ? createSequenceController(CFG.sequences.dismantle, dismantleCanvas)
    : null;

  function finishPreloader() {
    if (!preloaderEl) return;
    preloaderEl.classList.add("is-flash");
    setTimeout(() => {
      preloaderEl.classList.add("is-done");
    }, 180);
  }

  async function bootSequences() {
    if (prefersReducedMotion || !heroSeq || !dismantleSeq) {
      if (preloaderLine) preloaderLine.style.transform = "scaleX(1)";
      if (preloaderCount) preloaderCount.textContent = "100";
      setTimeout(finishPreloader, 150);
      return;
    }

    heroSeq.resizeCanvas();
    dismantleSeq.resizeCanvas();

    const initialTarget = Math.min(CFG.preloader.initialHeroFrames, CFG.sequences.hero.frameCount);

    await heroSeq.loadRange(0, initialTarget, 6, (done, total) => {
      const pct = Math.round((done / total) * 100);
      if (preloaderLine) preloaderLine.style.transform = `scaleX(${done / total})`;
      if (preloaderCount) preloaderCount.textContent = padNum(pct, 3);
    });

    heroSeq.drawFrame(0, true);
    finishPreloader();

    // Load remaining hero frames, then dismantle frames in background in order
    await heroSeq.loadRange(initialTarget, CFG.sequences.hero.frameCount, 6);
    await dismantleSeq.loadRange(0, CFG.sequences.dismantle.frameCount, 6);
    dismantleSeq.drawFrame(0, true);
  }

  /* ------------------------------------------------------------------------
     10. Film Grain Tile (8fps random shift, 3–4% opacity)
     ------------------------------------------------------------------------ */
  const grainCtx = grainCanvas ? grainCanvas.getContext("2d") : null;
  const grainTile = document.createElement("canvas");
  grainTile.width = 128;
  grainTile.height = 128;

  if (grainCtx && !prefersReducedMotion) {
    const tCtx = grainTile.getContext("2d");
    const imgData = tCtx.createImageData(128, 128);
    const buf = imgData.data;
    for (let i = 0; i < buf.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      buf[i] = v;
      buf[i + 1] = v;
      buf[i + 2] = v;
      buf[i + 3] = 255;
    }
    tCtx.putImageData(imgData, 0, 0);
  }

  function resizeGrain() {
    if (!grainCanvas) return;
    grainCanvas.width = window.innerWidth;
    grainCanvas.height = window.innerHeight;
  }

  let lastGrainTime = 0;
  function updateGrain(now) {
    if (!grainCtx || prefersReducedMotion) return;
    if (now - lastGrainTime < 125) return; // ~8fps
    lastGrainTime = now;

    const ox = Math.floor(Math.random() * 128);
    const oy = Math.floor(Math.random() * 128);
    const pattern = grainCtx.createPattern(grainTile, "repeat");
    if (!pattern) return;

    grainCtx.clearRect(0, 0, grainCanvas.width, grainCanvas.height);
    grainCtx.save();
    grainCtx.translate(-ox, -oy);
    grainCtx.fillStyle = pattern;
    grainCtx.fillRect(ox, oy, grainCanvas.width + 128, grainCanvas.height + 128);
    grainCtx.restore();
  }

  /* ------------------------------------------------------------------------
     11. Custom Headlight Cursor (Desktop Fine Pointer)
     ------------------------------------------------------------------------ */
  let mouseX = -100;
  let mouseY = -100;
  let cursorX = -100;
  let cursorY = -100;
  let cursorActive = false;

  if (hasFinePointer && cursorEl) {
    document.body.classList.add("has-custom-cursor");
    const cursorLabelEl = cursorEl.querySelector(".cursor-label");

    window.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!cursorActive) {
        cursorX = mouseX;
        cursorY = mouseY;
        cursorActive = true;
      }
      cursorEl.classList.remove("is-hidden");

      const target = e.target.closest("a, button, [role='button'], select, input");
      if (target) {
        cursorEl.classList.add("is-bar");
        if (cursorLabelEl) {
          cursorLabelEl.textContent = target.dataset.cursor || "VIEW";
        }
      } else {
        cursorEl.classList.remove("is-bar");
      }
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
      cursorEl.classList.add("is-hidden");
    });

    window.addEventListener("mousedown", () => {
      cursorEl.classList.add("is-pressed");
      setTimeout(() => cursorEl.classList.remove("is-pressed"), 120);
    });
  }

  function updateCursor() {
    if (!hasFinePointer || !cursorEl || !cursorActive) return;
    cursorX += (mouseX - cursorX) * CFG.cursorLerp;
    cursorY += (mouseY - cursorY) * CFG.cursorLerp;
    cursorEl.style.transform = `translate3d(${cursorX.toFixed(2)}px, ${cursorY.toFixed(2)}px, 0)`;
  }

  /* ------------------------------------------------------------------------
     12. Scroll-Driven UI Updates & Nav Visibility
     ------------------------------------------------------------------------ */
  let lastScrollY = window.scrollY;

  function updateNav() {
    if (!navEl) return;
    const y = window.scrollY;
    const delta = y - lastScrollY;
    if (y <= 40) {
      navEl.classList.remove("is-hidden");
    } else if (delta > 6) {
      navEl.classList.add("is-hidden");
    } else if (delta < -6) {
      navEl.classList.remove("is-hidden");
    }
    lastScrollY = y;
  }

  function getPinnedProgress(wrapper) {
    const denom = wrapper.offsetHeight - window.innerHeight;
    if (denom <= 0) return 0;
    return clamp(-wrapper.getBoundingClientRect().top / denom, 0, 1);
  }

  function updateHeroOverlays(progress) {
    if (heroProgress) {
      heroProgress.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    // Fade canvas to black over last 5% of hero scroll
    if (heroCanvas) {
      const fadeOpacity = progress >= 0.95 ? clamp((1 - progress) / 0.05, 0, 1) : 1;
      heroCanvas.style.opacity = fadeOpacity.toFixed(3);
    }

    // Chapters
    heroChapters.forEach((el, idx) => {
      const ch = CFG.heroChapters[idx];
      if (!ch) return;
      const active = progress >= ch.start && progress <= ch.end;
      el.classList.toggle("is-active", active);
    });

    // Left-edge HUD telemetry
    if (hudChapterNum) {
      let chStr = "01";
      if (progress >= 0.8) chStr = "04";
      else if (progress >= 0.5) chStr = "03";
      else if (progress >= 0.22) chStr = "02";
      hudChapterNum.textContent = chStr;
    }
    if (hudSpeed) {
      hudSpeed.textContent = padNum(Math.round(progress * 118), 3);
    }
    if (hudDistance) {
      hudDistance.textContent = (progress * 4.2).toFixed(1);
    }
  }

  function updateStatementWords() {
    if (!statementSection || !statementWords.length || prefersReducedMotion) return;
    const rect = statementSection.getBoundingClientRect();
    const vh = window.innerHeight;
    const startY = vh * 0.85;
    const endY = vh * 0.15;
    const p = clamp((startY - rect.top) / (startY - endY), 0, 1);

    const total = statementWords.length;
    statementWords.forEach((span, idx) => {
      const wordStart = idx / total;
      const wordEnd = (idx + 1.5) / total;
      const wp = clamp((p - wordStart) / (wordEnd - wordStart), 0, 1);
      const opacity = 0.15 + wp * 0.85;
      span.style.opacity = opacity.toFixed(3);
    });
  }

  function updateDismantleOverlays(progress) {
    if (dismantleProgress) {
      dismantleProgress.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    if (dismantleSeq) {
      const rect = dismantleSeq.getDrawRect();
      const dims = dismantleSeq.getDimensions();
      if (rect && dims.w && dims.h) {
        positionCallouts(rect, dims.w, dims.h);
      }
    }

    calloutNodes.forEach(({ config: c, line, dot, item }) => {
      const visible = progress >= c.threshold;
      line.classList.toggle("is-visible", visible);
      dot.classList.toggle("is-visible", visible);
      item.classList.toggle("is-visible", visible);
    });
  }

  /* ------------------------------------------------------------------------
     13. Single Master requestAnimationFrame Loop
     ------------------------------------------------------------------------ */
  function loop(now) {
    updateGrain(now);
    updateCursor();
    updateNav();

    if (!prefersReducedMotion && heroSeq && dismantleSeq) {
      const heroP = getPinnedProgress(heroWrapper);
      heroSeq.setTarget(heroP);
      heroSeq.tick();
      updateHeroOverlays(heroP);

      updateStatementWords();

      const dismantleP = getPinnedProgress(dismantleWrapper);
      dismantleSeq.setTarget(dismantleP);
      dismantleSeq.tick();
      updateDismantleOverlays(dismantleP);
    }

    requestAnimationFrame(loop);
  }

  function handleResize() {
    resizeGrain();
    if (!prefersReducedMotion && heroSeq && dismantleSeq) {
      heroSeq.handleBreakpointChange();
      dismantleSeq.handleBreakpointChange();
      heroSeq.resizeCanvas();
      dismantleSeq.resizeCanvas();
      lastDrawRectKey = "";
    }
  }

  window.addEventListener("resize", handleResize, { passive: true });

  resizeGrain();
  bootSequences();
  requestAnimationFrame(loop);
})();
