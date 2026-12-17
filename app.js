(() => {
  const D = window.WRAPPED_DATA;
  if (!D) return;

  const whoLabel = (sender) => (sender === "Ananya" ? "You" : "Me");

  // =========================================================================
  // 1. SWIPEABLE DECK ENGINE (15 SLIDES)
  // =========================================================================
  const track = document.getElementById("slides-track");
  const viewport = document.getElementById("slides-viewport");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const totalSlides = slides.length;
  const barsWrap = document.getElementById("story-bars");
  const counterEl = document.getElementById("slide-counter");
  const prevBtn = document.getElementById("prev-slide-btn");
  const nextBtn = document.getElementById("next-slide-btn");
  const swipeCue = document.getElementById("swipe-cue");
  const drawer = document.getElementById("chapters-drawer");
  const drawerList = document.getElementById("drawer-list");

  let currentSlide = 0;

  barsWrap.style.gridTemplateColumns = `repeat(${totalSlides}, 1fr)`;
  slides.forEach((sl, idx) => {
    const seg = document.createElement("button");
    seg.type = "button";
    seg.className = "story-seg";
    seg.setAttribute("aria-label", `Go to slide ${idx + 1}: ${sl.dataset.title}`);
    seg.addEventListener("click", () => goToSlide(idx));
    barsWrap.appendChild(seg);

    const item = document.createElement("button");
    item.type = "button";
    item.className = "drawer-item";
    item.innerHTML = `<div><span class="num">${String(idx + 1).padStart(2, "0")}</span>${sl.dataset.title}</div><span>→</span>`;
    item.addEventListener("click", () => {
      closeDrawer();
      goToSlide(idx);
    });
    drawerList.appendChild(item);
  });

  const segButtons = Array.from(barsWrap.children);
  const drawerItems = Array.from(drawerList.children);

  const updateDeckUI = () => {
    track.classList.remove("dragging");
    track.style.transform = `translate3d(${-currentSlide * 100}%, 0, 0)`;

    segButtons.forEach((seg, i) => {
      seg.classList.toggle("done", i < currentSlide);
      seg.classList.toggle("active", i === currentSlide);
    });

    drawerItems.forEach((item, i) => {
      item.classList.toggle("current", i === currentSlide);
    });

    counterEl.textContent = `${String(currentSlide + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;
    prevBtn.disabled = currentSlide === 0;

    if (currentSlide === totalSlides - 1) {
      nextBtn.textContent = "Restart ↺";
      swipeCue.textContent = "Our 2026 Wrapped";
    } else {
      nextBtn.textContent = "Next →";
      swipeCue.textContent = slides[currentSlide].dataset.title;
    }
  };

  const goToSlide = (idx) => {
    currentSlide = Math.max(0, Math.min(totalSlides - 1, idx));
    updateDeckUI();
  };

  prevBtn.addEventListener("click", () => goToSlide(currentSlide - 1));
  nextBtn.addEventListener("click", () => {
    if (currentSlide === totalSlides - 1) goToSlide(0);
    else goToSlide(currentSlide + 1);
  });

  document.getElementById("brand-home-btn").addEventListener("click", () => goToSlide(0));
  document.getElementById("replay-wrapped-btn").addEventListener("click", () => goToSlide(0));

  const openDrawer = () => {
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
  };
  const closeDrawer = () => {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
  };
  document.getElementById("chapters-open-btn").addEventListener("click", openDrawer);
  document.getElementById("chapters-close-btn").addEventListener("click", closeDrawer);

  window.addEventListener("keydown", (e) => {
    if (drawer.classList.contains("open")) {
      if (e.key === "Escape") closeDrawer();
      return;
    }
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === "ArrowRight") goToSlide(currentSlide + 1);
    if (e.key === "ArrowLeft") goToSlide(currentSlide - 1);
  });

  // Touch & Mouse Swipe Handling
  let touchStartX = 0;
  let touchStartY = 0;
  let touchDeltaX = 0;
  let touchStartTime = 0;
  let swipeAxis = null;
  let swipeIgnored = false;

  viewport.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      if (e.target.closest("[data-no-swipe]")) {
        swipeIgnored = true;
        return;
      }
      swipeIgnored = false;
      swipeAxis = null;
      touchDeltaX = 0;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchStartTime = performance.now();
    },
    { passive: true }
  );

  viewport.addEventListener(
    "touchmove",
    (e) => {
      if (swipeIgnored || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;

      if (!swipeAxis) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        swipeAxis = Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y";
      }

      if (swipeAxis === "x") {
        if (e.cancelable) e.preventDefault();
        touchDeltaX = dx;
        const atEdge = (currentSlide === 0 && dx > 0) || (currentSlide === totalSlides - 1 && dx < 0);
        const effDx = atEdge ? dx * 0.28 : dx;
        const width = viewport.clientWidth || 390;
        track.classList.add("dragging");
        track.style.transform = `translate3d(${-currentSlide * 100 + (effDx / width) * 100}%, 0, 0)`;
      }
    },
    { passive: false }
  );

  const finishTouch = () => {
    if (swipeIgnored || swipeAxis !== "x") return;
    const elapsed = Math.max(1, performance.now() - touchStartTime);
    const velocity = Math.abs(touchDeltaX) / elapsed;
    const shouldAdvance = Math.abs(touchDeltaX) > 46 || (Math.abs(touchDeltaX) > 20 && velocity > 0.35);

    if (shouldAdvance && touchDeltaX < 0 && currentSlide < totalSlides - 1) {
      goToSlide(currentSlide + 1);
    } else if (shouldAdvance && touchDeltaX > 0 && currentSlide > 0) {
      goToSlide(currentSlide - 1);
    } else {
      updateDeckUI();
    }
    swipeAxis = null;
    touchDeltaX = 0;
  };

  viewport.addEventListener("touchend", finishTouch, { passive: true });
  viewport.addEventListener("touchcancel", finishTouch, { passive: true });

  let mouseDown = false;
  viewport.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || e.target.closest("[data-no-swipe], button, input, a")) return;
    mouseDown = true;
    swipeIgnored = false;
    swipeAxis = null;
    touchDeltaX = 0;
    touchStartX = e.clientX;
    touchStartY = e.clientY;
    touchStartTime = performance.now();
  });
  window.addEventListener("mousemove", (e) => {
    if (!mouseDown) return;
    const dx = e.clientX - touchStartX;
    const dy = e.clientY - touchStartY;
    if (!swipeAxis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      swipeAxis = Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y";
    }
    if (swipeAxis === "x") {
      touchDeltaX = dx;
      const atEdge = (currentSlide === 0 && dx > 0) || (currentSlide === totalSlides - 1 && dx < 0);
      const effDx = atEdge ? dx * 0.28 : dx;
      const width = viewport.clientWidth || 390;
      track.classList.add("dragging");
      track.style.transform = `translate3d(${-currentSlide * 100 + (effDx / width) * 100}%, 0, 0)`;
    }
  });
  window.addEventListener("mouseup", () => {
    if (!mouseDown) return;
    mouseDown = false;
    finishTouch();
  });

  updateDeckUI();
  swipeCue.textContent = "Swipe left or tap Next";

  // =========================================================================
  // 2. HERO COUNT-UP
  // =========================================================================
  const heroCountEl = document.getElementById("hero-count");
  const startAnim = performance.now();
  const animateHero = (now) => {
    const t = Math.min(1, (now - startAnim) / 850);
    const eased = 1 - Math.pow(1 - t, 3);
    heroCountEl.textContent = Math.round(D.totalMsgs * eased).toLocaleString();
    if (t < 1) requestAnimationFrame(animateHero);
  };
  requestAnimationFrame(animateHero);

  // =========================================================================
  // 3. SLIDE 02: WHEN WE TYPE (24H SVG CHART)
  // =========================================================================
  const formatHour = (h) => {
    if (h === 0) return "12:00 AM";
    if (h < 12) return `${h}:00 AM`;
    if (h === 12) return "12:00 PM";
    return `${h - 12}:00 PM`;
  };

  const chartEl = document.getElementById("hourly-chart");
  const readoutEl = document.getElementById("hourly-readout");
  let activeSeries = "both";
  let activeHour = 21;

  const renderHourlyChart = () => {
    const W = 480;
    const H = 182;
    const pad = { top: 12, right: 10, bottom: 24, left: 34 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;

    const ananya = D.hourly.Ananya;
    const kiro = D.hourly.Kiro;
    const maxVal = Math.max(...ananya, ...kiro);
    const yMax = Math.ceil(maxVal / 1000) * 1000;

    const xFor = (i) => pad.left + (i / 23) * innerW;
    const yFor = (v) => pad.top + innerH - (v / yMax) * innerH;

    const smoothPath = (arr) => {
      const pts = arr.map((v, i) => [xFor(i), yFor(v)]);
      let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const cx = ((x0 + x1) / 2).toFixed(1);
        d += ` C ${cx} ${y0.toFixed(1)}, ${cx} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      }
      return d;
    };

    const areaPath = (arr) => {
      const base = (pad.top + innerH).toFixed(1);
      return `${smoothPath(arr)} L ${xFor(23).toFixed(1)} ${base} L ${xFor(0).toFixed(1)} ${base} Z`;
    };

    const yTicks = [0, yMax / 2, yMax];
    const xTicks = [0, 6, 12, 18, 23];
    const xLabels = { 0: "12a", 6: "6a", 12: "12p", 18: "6p", 23: "11p" };
    const showAnanya = activeSeries === "both" || activeSeries === "Ananya";
    const showKiro = activeSeries === "both" || activeSeries === "Kiro";
    const selX = xFor(activeHour);

    chartEl.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" id="hourly-svg" role="img" aria-label="Hourly message distribution">
        <defs>
          <linearGradient id="gradAnanya" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#d64572" stop-opacity="0.25" />
            <stop offset="100%" stop-color="#d64572" stop-opacity="0.01" />
          </linearGradient>
          <linearGradient id="gradKiro" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2c527a" stop-opacity="0.23" />
            <stop offset="100%" stop-color="#2c527a" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${yTicks
          .map((t) => {
            const y = yFor(t).toFixed(1);
            return `
              <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="rgba(30,22,21,0.08)" stroke-dasharray="3 3" />
              <text x="${pad.left - 7}" y="${Number(y) + 3.5}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#96817b">${t === 0 ? "0" : t / 1000 + "k"}</text>
            `;
          })
          .join("")}
        ${xTicks
          .map((h) => `<text x="${xFor(h).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#96817b">${xLabels[h]}</text>`)
          .join("")}
        ${showAnanya ? `<path d="${areaPath(ananya)}" fill="url(#gradAnanya)" />` : ""}
        ${showKiro ? `<path d="${areaPath(kiro)}" fill="url(#gradKiro)" />` : ""}
        ${showAnanya ? `<path d="${smoothPath(ananya)}" fill="none" stroke="#d64572" stroke-width="2.4" stroke-linecap="round" />` : ""}
        ${showKiro ? `<path d="${smoothPath(kiro)}" fill="none" stroke="#2c527a" stroke-width="2.4" stroke-linecap="round" />` : ""}
        <line x1="${selX}" y1="${pad.top}" x2="${selX}" y2="${pad.top + innerH}" stroke="rgba(30,22,21,0.28)" stroke-width="1.1" stroke-dasharray="3 3" />
        ${showAnanya ? `<circle cx="${selX}" cy="${yFor(ananya[activeHour])}" r="4.5" fill="#d64572" stroke="#fff" stroke-width="1.8" />` : ""}
        ${showKiro ? `<circle cx="${selX}" cy="${yFor(kiro[activeHour])}" r="4.5" fill="#2c527a" stroke="#fff" stroke-width="1.8" />` : ""}
      </svg>
    `;

    readoutEl.innerHTML = `
      <span class="readout-hour">${formatHour(activeHour)}</span>
      <div class="readout-vals">
        ${showAnanya ? `<span class="val-ananya">You: ${ananya[activeHour].toLocaleString()}</span>` : ""}
        ${showKiro ? `<span class="val-kiro">Me: ${kiro[activeHour].toLocaleString()}</span>` : ""}
      </div>
    `;

    const svg = document.getElementById("hourly-svg");
    const pickHour = (clientX) => {
      const rect = svg.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * W;
      const frac = Math.min(1, Math.max(0, (relX - pad.left) / innerW));
      const h = Math.round(frac * 23);
      if (h !== activeHour) {
        activeHour = h;
        renderHourlyChart();
      }
    };
    svg.addEventListener("pointerdown", (e) => pickHour(e.clientX));
    svg.addEventListener("pointermove", (e) => {
      if (e.buttons > 0 || e.pointerType === "mouse") pickHour(e.clientX);
    });
    svg.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches[0]) pickHour(e.touches[0].clientX);
      },
      { passive: true }
    );
  };

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSeries = btn.dataset.series;
      renderHourlyChart();
    });
  });
  renderHourlyChart();

  // =========================================================================
  // 4. SLIDE 03: MIDNIGHT CALL OWLS (339 WHATSAPP CALLS)
  // =========================================================================
  const callBarsEl = document.getElementById("call-bars");
  const callReadoutEl = document.getElementById("call-readout");
  let selectedCallHour = 23;
  const maxCallHour = Math.max(...D.calls.hourly);

  const renderCallBars = () => {
    const cnt = D.calls.hourly[selectedCallHour];
    const isPeak = selectedCallHour === 23;
    callReadoutEl.innerHTML = `
      <span class="readout-hour">${formatHour(selectedCallHour)}</span>
      <span class="val-ananya" style="font-size:0.78rem;font-weight:600;">${cnt} ${cnt === 1 ? "call" : "calls"}${isPeak ? " (our #1 hour!)" : ""}</span>
    `;

    callBarsEl.innerHTML = D.calls.hourly
      .map((v, h) => {
        const pct = maxCallHour ? Math.max(4, Math.round((v / maxCallHour) * 100)) : 4;
        const isNight = h >= 22 || h <= 1;
        return `
          <button type="button" class="call-bar-btn ${isNight ? "night" : ""} ${h === selectedCallHour ? "selected" : ""}" data-hour="${h}" aria-label="${formatHour(h)}: ${v} calls">
            <span class="call-bar-fill" style="height:${pct}%"></span>
          </button>
        `;
      })
      .join("");

    callBarsEl.querySelectorAll(".call-bar-btn").forEach((b) => {
      b.addEventListener("click", () => {
        selectedCallHour = Number(b.dataset.hour);
        renderCallBars();
      });
    });
  };
  renderCallBars();

  // =========================================================================
  // 5. LAUGHS, LOVE METER, PET NAMES, MEDIA, GYM, CRAVINGS
  // =========================================================================
  const combinedLaughs = {};
  ["Ananya", "Kiro"].forEach((p) => {
    Object.entries(D.laughs.breakdown[p]).forEach(([k, v]) => {
      combinedLaughs[k] = (combinedLaughs[k] || 0) + v;
    });
  });
  document.getElementById("combined-laugh-chips").innerHTML = Object.entries(combinedLaughs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([k, v]) => `<span class="chip">${k} <strong>${v.toLocaleString()}</strong></span>`)
    .join("");

  document.getElementById("love-emoji-chips").innerHTML = D.loveMeter.emojis
    .map(
      (e) =>
        `<span class="chip">${e.emoji} <strong>${e.total.toLocaleString()}</strong> <span style="font-size:0.67rem;color:#96817b;">(You ${e.Ananya}·Me ${e.Kiro})</span></span>`
    )
    .join("");

  let sweetPage = 0;
  const sweetBtn = document.getElementById("next-sweet-btn");
  const sweetThread = document.getElementById("sweetest-thread");
  const renderSweetNotes = () => {
    const pair = D.loveMeter.sweetest.slice(sweetPage * 2, sweetPage * 2 + 2);
    sweetThread.innerHTML = pair
      .map(
        (m) => `
        <div class="bubble-row ${m.sender.toLowerCase()}">
          <span class="bubble-meta">${whoLabel(m.sender)} · ${m.date}</span>
          <div class="bubble">${m.text}</div>
        </div>
      `
      )
      .join("");
    sweetBtn.textContent = `More notes (${sweetPage + 1}/3) ↻`;
  };
  sweetBtn.addEventListener("click", () => {
    sweetPage = (sweetPage + 1) % 3;
    renderSweetNotes();
  });
  renderSweetNotes();

  // Pet Names (with booboo highlighted!)
  document.getElementById("pet-names-grid").innerHTML = D.petNames
    .map(
      (p) =>
        `<span class="chip ${p.name === "booboo" ? "highlight" : ""}">${p.name} <strong>${p.total}</strong> <span style="font-size:0.67rem;color:#96817b;">(You ${p.Ananya}·Me ${p.Kiro})</span></span>`
    )
    .join("");

  // Media compare rows
  const mediaRows = [
    { label: "Voice Notes", key: "voiceNotes" },
    { label: "Photos", key: "images" },
    { label: "Videos", key: "videos" }
  ];
  document.getElementById("media-compare-list").innerHTML = mediaRows
    .map(({ label, key }) => {
      const a = D.media[key].Ananya;
      const k = D.media[key].Kiro;
      const tot = a + k || 1;
      return `
        <div class="compare-row" style="background: var(--bg);">
          <div class="compare-row-top">
            <span class="compare-row-title">${label}</span>
            <span class="compare-row-counts">You ${a.toLocaleString()} · Me ${k.toLocaleString()}</span>
          </div>
          <div class="bar-track thin">
            <div class="bar-seg ananya" style="width: ${((a / tot) * 100).toFixed(1)}%"></div>
            <div class="bar-seg kiro" style="width: ${((k / tot) * 100).toFixed(1)}%"></div>
          </div>
        </div>
      `;
    })
    .join("");

  // Gym keywords
  const gymCombined = {};
  ["Kiro", "Ananya"].forEach((p) => {
    Object.entries(D.gym.topKeywords[p]).forEach(([w, c]) => {
      gymCombined[w] = (gymCombined[w] || 0) + c;
    });
  });
  document.getElementById("gym-keywords").innerHTML = Object.entries(gymCombined)
    .sort((a, b) => b[1] - a[1])
    .map(([w, c]) => `<span class="chip">${w} <strong>${c}</strong></span>`)
    .join("");

  // Cravings Menu (Slide 10)
  document.getElementById("cravings-list").innerHTML = D.cravings
    .map((c) => {
      const tot = c.total || 1;
      const aPct = ((c.Ananya / tot) * 100).toFixed(1);
      const kPct = ((c.Kiro / tot) * 100).toFixed(1);
      return `
        <div class="craving-item">
          <div class="craving-top">
            <span class="craving-name">${c.name} <span style="font-weight:400;color:var(--ink-soft);">(${c.total})</span></span>
            <span class="craving-nums">You ${c.Ananya} · Me ${c.Kiro}</span>
          </div>
          <div class="bar-track thin">
            <div class="bar-seg ananya" style="width:${aPct}%"></div>
            <div class="bar-seg kiro" style="width:${kPct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");

  // =========================================================================
  // 6. SLIDE 12: MONTHLY EVOLUTION CHART & 222-DAY HEATMAP
  // =========================================================================
  const monthlyBarsEl = document.getElementById("monthly-bars");
  const monthlyReadoutEl = document.getElementById("monthly-readout");
  let selectedMonthIdx = 5; // October (index 5)
  const maxMonthAvg = Math.max(...D.monthly.map((m) => m.avg));

  const renderMonthlyChart = () => {
    const sel = D.monthly[selectedMonthIdx];
    monthlyReadoutEl.innerHTML = `
      <span class="readout-hour">${sel.month} 2026 · ${sel.avg}/day</span>
      <div class="readout-vals">
        <span style="color:var(--ink-muted);font-family:var(--font-mono);font-size:0.73rem;">${sel.total.toLocaleString()} msgs (You ${sel.Ananya.toLocaleString()} · Me ${sel.Kiro.toLocaleString()})</span>
      </div>
    `;

    monthlyBarsEl.innerHTML = D.monthly
      .map((m, idx) => {
        const pct = Math.max(12, Math.round((m.avg / maxMonthAvg) * 100));
        return `
          <button type="button" class="month-col ${idx === selectedMonthIdx ? "selected" : ""}" data-idx="${idx}" aria-label="${m.month}: ${m.avg} messages per day">
            <div class="month-bar-wrap">
              <div class="month-bar-fill" style="height:${pct}%"></div>
            </div>
            <span class="month-lbl">${m.month}</span>
          </button>
        `;
      })
      .join("");

    monthlyBarsEl.querySelectorAll(".month-col").forEach((col) => {
      col.addEventListener("click", () => {
        selectedMonthIdx = Number(col.dataset.idx);
        renderMonthlyChart();
      });
    });
  };
  renderMonthlyChart();

  const hmGrid = document.getElementById("heatmap-grid");
  const hmDate = document.getElementById("hm-date");
  const hmDetail = document.getElementById("hm-detail");
  const fmtIso = (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };
  const levelFor = (t) => (t < 200 ? "hm-l0" : t < 400 ? "hm-l1" : t < 650 ? "hm-l2" : t < 950 ? "hm-l3" : "hm-l4");

  let selectedHm = null;
  const dailyMap = {};
  D.daily.forEach((day) => {
    dailyMap[day.d] = day;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hm-cell ${levelFor(day.t)}`;
    btn.setAttribute("aria-label", `${fmtIso(day.d)}: ${day.t} messages`);
    if (day.d === D.busiestDay.iso) {
      btn.classList.add("selected");
      selectedHm = btn;
    }
    btn.addEventListener("click", () => {
      if (selectedHm) selectedHm.classList.remove("selected");
      btn.classList.add("selected");
      selectedHm = btn;
      hmDate.textContent = fmtIso(day.d);
      hmDetail.textContent = `${day.t.toLocaleString()} msgs · You ${day.a} · Me ${day.k}`;
    });
    hmGrid.appendChild(btn);
  });

  // =========================================================================
  // 7. SLIDE 13: "WHO SAID IT: YOU OR ME?" MINI-GAME
  // =========================================================================
  const ROUND_SIZE = 8;
  const quizCard = document.getElementById("quiz-card");
  let poolIndex = 0;
  let shuffledPool = [...D.quizQuotes];

  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  shuffle(shuffledPool);

  let roundQuotes = [];
  let qIdx = 0;
  let score = 0;
  let answered = false;

  const dealRound = () => {
    if (poolIndex + ROUND_SIZE > shuffledPool.length) {
      shuffle(shuffledPool);
      poolIndex = 0;
    }
    roundQuotes = shuffledPool.slice(poolIndex, poolIndex + ROUND_SIZE);
    poolIndex += ROUND_SIZE;
    qIdx = 0;
    score = 0;
    answered = false;
    renderQuizQuestion();
  };

  const renderQuizQuestion = () => {
    const item = roundQuotes[qIdx];
    answered = false;
    quizCard.innerHTML = `
      <div class="quiz-meta">
        <span>Quote ${qIdx + 1} of ${ROUND_SIZE}</span>
        <span id="quiz-live-score">Score: ${score} / ${qIdx}</span>
      </div>
      <div class="quiz-quote-box">
        <p class="quiz-quote-text">“${item.quote}”</p>
      </div>
      <div class="quiz-choices">
        <button type="button" class="quiz-choice-btn ananya" data-guess="Ananya">You (Ananya)</button>
        <button type="button" class="quiz-choice-btn kiro" data-guess="Kiro">Me (Kiro)</button>
      </div>
      <div class="quiz-feedback" id="quiz-feedback" hidden>
        <div id="quiz-feedback-text"></div>
        <button type="button" class="quiz-next-btn" id="quiz-next-btn">${qIdx + 1 === ROUND_SIZE ? "See Your Score →" : "Next Quote →"}</button>
      </div>
    `;

    quizCard.querySelectorAll(".quiz-choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        const guess = btn.dataset.guess;
        const right = guess === item.sender;
        if (right) score++;
        document.getElementById("quiz-live-score").textContent = `Score: ${score} / ${qIdx + 1}`;

        quizCard.querySelectorAll(".quiz-choice-btn").forEach((b) => {
          if (b.dataset.guess === item.sender) b.classList.add("correct");
          else if (b === btn && !right) b.classList.add("wrong");
        });

        const fb = document.getElementById("quiz-feedback");
        const fbText = document.getElementById("quiz-feedback-text");
        const whoText = item.sender === "Ananya" ? "that was you!" : "that was me!";
        fbText.innerHTML = `<strong>${right ? "You nailed it!" : `Nope — ${whoText}`}</strong> (${item.date}) · <em>${item.vibe}</em>`;
        fb.hidden = false;
      });
    });

    document.getElementById("quiz-next-btn").addEventListener("click", () => {
      qIdx++;
      if (qIdx < ROUND_SIZE) renderQuizQuestion();
      else renderQuizResult();
    });
  };

  const renderQuizResult = () => {
    let title = "Certified Booboo Telepathy";
    if (score <= 3) title = "Sleepy Baby Memory Mode";
    else if (score <= 5) title = "Pretty Cute Effort, Babe";
    else if (score <= 7) title = "Locked In With Me";

    quizCard.innerHTML = `
      <div style="text-align:center; padding: 10px 4px;">
        <p class="eyebrow">Your Score</p>
        <div class="winner-big ananya" style="font-size: 3rem; margin: 6px 0;">${score} / ${ROUND_SIZE}</div>
        <p style="font-family: var(--font-display); font-size: 1.5rem; margin-bottom: 8px;">${title}</p>
        <p class="stat-sub" style="margin-bottom: 16px;">Want 8 more real quotes from our vault?</p>
        <button type="button" class="primary-action-btn rose" id="quiz-replay-btn">Play Another Round ↻</button>
      </div>
    `;
    document.getElementById("quiz-replay-btn").addEventListener("click", dealRound);
  };

  dealRound();

  // =========================================================================
  // 8. SLIDE 14: OUR MEMORY LANE (FIGHT-FREE)
  // =========================================================================
  const dateInput = document.getElementById("memory-date-input");
  const memTitle = document.getElementById("memory-day-title");
  const memCount = document.getElementById("memory-day-count");
  const memThread = document.getElementById("memory-thread");
  const allMemoryDates = Object.keys(D.memories).sort();
  let lastHighlightIdx = -1;

  const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const showMemoryForDate = (iso) => {
    const targetIso = D.memories[iso] ? iso : allMemoryDates[0];
    dateInput.value = targetIso;
    memTitle.textContent = fmtIso(targetIso);
    const dStat = dailyMap[targetIso];
    memCount.textContent = dStat ? `${dStat.t.toLocaleString()} msgs from us` : "";

    const msgs = D.memories[targetIso] || [];
    memThread.innerHTML = msgs
      .map(
        (m) => `
        <div class="bubble-row ${m.s.toLowerCase()}">
          <span class="bubble-meta">${whoLabel(m.s)} · ${m.t}</span>
          <div class="bubble">${escapeHtml(m.m)}</div>
        </div>
      `
      )
      .join("");
  };

  dateInput.addEventListener("change", () => {
    if (dateInput.value) showMemoryForDate(dateInput.value);
  });

  document.getElementById("prev-day-btn").addEventListener("click", () => {
    const idx = allMemoryDates.indexOf(dateInput.value);
    const prevIdx = idx > 0 ? idx - 1 : allMemoryDates.length - 1;
    showMemoryForDate(allMemoryDates[prevIdx]);
  });

  document.getElementById("next-day-btn").addEventListener("click", () => {
    const idx = allMemoryDates.indexOf(dateInput.value);
    const nextIdx = idx >= 0 && idx < allMemoryDates.length - 1 ? idx + 1 : 0;
    showMemoryForDate(allMemoryDates[nextIdx]);
  });

  document.getElementById("random-memory-btn").addEventListener("click", () => {
    const pool = D.highlightDates && D.highlightDates.length ? D.highlightDates : allMemoryDates;
    let pickIdx = Math.floor(Math.random() * pool.length);
    if (pickIdx === lastHighlightIdx) pickIdx = (pickIdx + 1) % pool.length;
    lastHighlightIdx = pickIdx;
    showMemoryForDate(pool[pickIdx]);
  });

  showMemoryForDate("2026-06-05");

  // =========================================================================
  // 9. CONFETTI CELEBRATION
  // =========================================================================
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let animId = null;

  const resizeCanvas = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  document.getElementById("celebrate-btn").addEventListener("click", () => {
    const colors = ["#d64572", "#2c527a", "#e88fab", "#f2b880", "#ffffff"];
    for (let i = 0; i < 95; i++) {
      particles.push({
        x: window.innerWidth * (0.2 + Math.random() * 0.6),
        y: window.innerHeight * 0.72,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 14 - 5,
        size: 5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[i % colors.length],
        life: 1
      });
    }
    if (!animId) {
      const loop = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.32;
          p.rot += p.vrot;
          p.life -= 0.012;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        });
        particles = particles.filter((p) => p.life > 0);
        if (particles.length > 0) animId = requestAnimationFrame(loop);
        else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          animId = null;
        }
      };
      animId = requestAnimationFrame(loop);
    }
  });
})();
