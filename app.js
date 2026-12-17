(() => {
  const D = window.WRAPPED_DATA;
  if (!D) return;

  // 1. Scroll progress bar
  const progressFill = document.getElementById("progress-fill");
  const updateProgress = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    progressFill.style.width = `${pct}%`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // 2. Scroll reveal for chapters
  const chapters = document.querySelectorAll(".chapter");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  chapters.forEach((c) => io.observe(c));

  // 3. Subtle number count-up on load
  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    const duration = 900;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased).toLocaleString();
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // 4. Interactive 24-Hour Distribution SVG Chart (Who Types When)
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
    const W = 520;
    const H = 210;
    const pad = { top: 14, right: 12, bottom: 28, left: 36 };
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
      const line = smoothPath(arr);
      const base = (pad.top + innerH).toFixed(1);
      return `${line} L ${xFor(23).toFixed(1)} ${base} L ${xFor(0).toFixed(1)} ${base} Z`;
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
            <stop offset="0%" stop-color="#d64572" stop-opacity="0.26" />
            <stop offset="100%" stop-color="#d64572" stop-opacity="0.01" />
          </linearGradient>
          <linearGradient id="gradKiro" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2c527a" stop-opacity="0.24" />
            <stop offset="100%" stop-color="#2c527a" stop-opacity="0.01" />
          </linearGradient>
        </defs>

        ${yTicks
          .map((t) => {
            const y = yFor(t).toFixed(1);
            return `
              <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="rgba(30,22,21,0.08)" stroke-dasharray="3 3" />
              <text x="${pad.left - 8}" y="${Number(y) + 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#998580">${t === 0 ? "0" : t / 1000 + "k"}</text>
            `;
          })
          .join("")}

        ${xTicks
          .map((h) => {
            const x = xFor(h).toFixed(1);
            return `<text x="${x}" y="${H - 6}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#998580">${xLabels[h]}</text>`;
          })
          .join("")}

        ${showAnanya ? `<path d="${areaPath(ananya)}" fill="url(#gradAnanya)" />` : ""}
        ${showKiro ? `<path d="${areaPath(kiro)}" fill="url(#gradKiro)" />` : ""}
        ${showAnanya ? `<path d="${smoothPath(ananya)}" fill="none" stroke="#d64572" stroke-width="2.5" stroke-linecap="round" />` : ""}
        ${showKiro ? `<path d="${smoothPath(kiro)}" fill="none" stroke="#2c527a" stroke-width="2.5" stroke-linecap="round" />` : ""}

        <line x1="${selX}" y1="${pad.top}" x2="${selX}" y2="${pad.top + innerH}" stroke="rgba(30,22,21,0.28)" stroke-width="1.2" stroke-dasharray="3 3" />
        ${showAnanya ? `<circle cx="${selX}" cy="${yFor(ananya[activeHour])}" r="5" fill="#d64572" stroke="#fff" stroke-width="2" />` : ""}
        ${showKiro ? `<circle cx="${selX}" cy="${yFor(kiro[activeHour])}" r="5" fill="#2c527a" stroke="#fff" stroke-width="2" />` : ""}
      </svg>
    `;

    readoutEl.innerHTML = `
      <span class="readout-hour">${formatHour(activeHour)}</span>
      <div class="readout-vals">
        ${showAnanya ? `<span class="val-ananya">Ananya: ${ananya[activeHour].toLocaleString()}</span>` : ""}
        ${showKiro ? `<span class="val-kiro">Kiro: ${kiro[activeHour].toLocaleString()}</span>` : ""}
      </div>
    `;

    const svg = document.getElementById("hourly-svg");
    const pickHourFromClientX = (clientX) => {
      const rect = svg.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * W;
      const frac = Math.min(1, Math.max(0, (relX - pad.left) / innerW));
      const h = Math.round(frac * 23);
      if (h !== activeHour) {
        activeHour = h;
        renderHourlyChart();
      }
    };

    svg.addEventListener("pointerdown", (e) => pickHourFromClientX(e.clientX));
    svg.addEventListener("pointermove", (e) => {
      if (e.buttons > 0 || e.pointerType === "mouse") pickHourFromClientX(e.clientX);
    });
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

  // 5. Laugh signature chips
  const renderChips = (elId, obj) => {
    const el = document.getElementById(elId);
    el.innerHTML = Object.entries(obj)
      .slice(0, 5)
      .map(([k, v]) => `<span class="chip">${k} <strong>${v.toLocaleString()}</strong></span>`)
      .join("");
  };
  renderChips("ananya-laugh-chips", D.laughs.breakdown.Ananya);
  renderChips("kiro-laugh-chips", D.laughs.breakdown.Kiro);

  // 6. Media comparison rows (Voice Notes, Photos, Videos, GIFs)
  const mediaRows = [
    { label: "Voice Notes", key: "voiceNotes" },
    { label: "Photos", key: "images" },
    { label: "Videos", key: "videos" },
    { label: "GIFs", key: "gifs" }
  ];
  const mediaListEl = document.getElementById("media-compare-list");
  mediaListEl.innerHTML = mediaRows
    .map(({ label, key }) => {
      const a = D.media[key].Ananya;
      const k = D.media[key].Kiro;
      const tot = a + k || 1;
      const aPct = ((a / tot) * 100).toFixed(1);
      const kPct = ((k / tot) * 100).toFixed(1);
      return `
        <div class="compare-row">
          <div class="compare-row-top">
            <span class="compare-row-title">${label}</span>
            <span class="compare-row-counts">Ananya ${a.toLocaleString()} · Kiro ${k.toLocaleString()}</span>
          </div>
          <div class="bar-track thin">
            <div class="bar-seg ananya" style="width: ${aPct}%"></div>
            <div class="bar-seg kiro" style="width: ${kPct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");

  // 7. Gym keywords
  const gymCombined = {};
  ["Kiro", "Ananya"].forEach((p) => {
    Object.entries(D.gym.topKeywords[p]).forEach(([w, c]) => {
      gymCombined[w] = (gymCombined[w] || 0) + c;
    });
  });
  const gymKwEl = document.getElementById("gym-keywords");
  gymKwEl.innerHTML = Object.entries(gymCombined)
    .sort((a, b) => b[1] - a[1])
    .map(([w, c]) => `<span class="chip">${w} <strong>${c}</strong></span>`)
    .join("");

  // 8. Busiest day mini bars & Top 5 days
  const bBars = document.getElementById("busiest-day-bars");
  const bMax = Math.max(...D.busiestDay.hourly);
  bBars.innerHTML = D.busiestDay.hourly
    .map((v, i) => {
      const hPct = bMax ? Math.max(3, Math.round((v / bMax) * 100)) : 3;
      const isPeak = v === bMax;
      return `<div class="mini-bar ${isPeak ? "peak" : ""}" style="height: ${hPct}%" title="${formatHour(i)}: ${v} msgs"></div>`;
    })
    .join("");

  const top5El = document.getElementById("top-5-days");
  top5El.innerHTML = D.top5Days
    .map(
      (d, idx) => `
      <div class="top-day-item">
        <span>#${idx + 1} · ${d.date}, 2026</span>
        <strong>${d.total.toLocaleString()} msgs</strong>
      </div>
    `
    )
    .join("");

  // 9. Longest message expandable quotes
  const setupQuote = (quoteId, btnId, fullText) => {
    const qEl = document.getElementById(quoteId);
    const bEl = document.getElementById(btnId);
    const shortText = fullText.slice(0, 130) + "…";
    qEl.textContent = `"${shortText}"`;
    bEl.addEventListener("click", () => {
      const expanded = bEl.dataset.expanded === "true";
      qEl.textContent = expanded ? `"${shortText}"` : `"${fullText}"`;
      bEl.textContent = expanded ? "Read excerpt" : "Collapse";
      bEl.dataset.expanded = String(!expanded);
    });
  };
  setupQuote("longest-kiro-quote", "toggle-kiro-quote", D.longest.Kiro.preview);
  setupQuote("longest-ananya-quote", "toggle-ananya-quote", D.longest.Ananya.preview);

  // 10. 222-Day Interactive Heatmap
  const hmGrid = document.getElementById("heatmap-grid");
  const hmDate = document.getElementById("hm-date");
  const hmDetail = document.getElementById("hm-detail");

  const levelFor = (t) => {
    if (t < 200) return "hm-l0";
    if (t < 400) return "hm-l1";
    if (t < 650) return "hm-l2";
    if (t < 950) return "hm-l3";
    return "hm-l4";
  };

  const fmtIso = (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  let selectedBtn = null;
  D.daily.forEach((day) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hm-cell ${levelFor(day.t)}`;
    btn.setAttribute("aria-label", `${fmtIso(day.d)}: ${day.t} messages`);
    if (day.d === D.busiestDay.iso) {
      btn.classList.add("selected");
      selectedBtn = btn;
    }
    const select = () => {
      if (selectedBtn) selectedBtn.classList.remove("selected");
      btn.classList.add("selected");
      selectedBtn = btn;
      hmDate.textContent = fmtIso(day.d);
      hmDetail.textContent = `${day.t.toLocaleString()} msgs · Ananya ${day.a} · Kiro ${day.k}`;
    };
    btn.addEventListener("click", select);
    btn.addEventListener("mouseenter", select);
    hmGrid.appendChild(btn);
  });

  // 11. Pet Name Leaderboard
  const petEl = document.getElementById("pet-names-grid");
  const petEntries = Object.entries(D.petNames)
    .map(([name, counts]) => ({ name, total: counts.Kiro + counts.Ananya, ...counts }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total);

  petEl.innerHTML = petEntries
    .map(
      (p) =>
        `<span class="chip">${p.name} <strong>${p.total}</strong> <span style="font-size:0.7rem;color:#998580;">(A ${p.Ananya} · K ${p.Kiro})</span></span>`
    )
    .join("");

  // 12. Confetti celebration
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

  const launchConfetti = () => {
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
          p.life -= 0.011;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        });
        particles = particles.filter((p) => p.life > 0);
        if (particles.length > 0) {
          animId = requestAnimationFrame(loop);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          animId = null;
        }
      };
      animId = requestAnimationFrame(loop);
    }
  };

  document.getElementById("celebrate-btn").addEventListener("click", launchConfetti);
})();
