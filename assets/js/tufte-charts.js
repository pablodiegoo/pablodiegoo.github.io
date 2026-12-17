/* ==========================================================================
   Tufte Charts — Lightweight Reusable SVG Engine (Vanilla JS, Zero Deps)
   Supports: "line", "stacked-bar", "dot-bar", "scatter"
   ========================================================================== */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  const TOKEN_MAP = {
    primary: "var(--tc-primary)",
    accent: "var(--tc-accent)",
    teal: "var(--tc-teal)",
    amber: "var(--tc-amber)",
    negative: "var(--tc-negative)",
    purple: "var(--tc-purple)",
    muted: "var(--tc-neutral)",
    rule: "var(--tc-axis)",
  };

  const FMT_BRL = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const FMT_BRL_COMPACT = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  const FMT_NUM = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });

  const MONTHS_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

  function resolveColor(token, fallbackIdx) {
    if (token && TOKEN_MAP[token]) return TOKEN_MAP[token];
    if (token && token.startsWith("#")) return token;
    const defaults = [
      TOKEN_MAP.primary,
      TOKEN_MAP.teal,
      TOKEN_MAP.amber,
      TOKEN_MAP.purple,
      TOKEN_MAP.negative,
      TOKEN_MAP.muted,
    ];
    return defaults[(fallbackIdx || 0) % defaults.length];
  }

  function formatValue(val, fmt, compact) {
    if (val === null || val === undefined || Number.isNaN(val)) return "—";
    if (fmt === "currency_brl") {
      if (compact && Math.abs(val) >= 10000) {
        return "R$ " + (val / 1000).toFixed(1).replace(".", ",") + "k";
      }
      return compact ? FMT_BRL_COMPACT.format(val) : FMT_BRL.format(val);
    }
    if (fmt === "percent") {
      const sign = val > 0 ? "+" : "";
      const decimals = compact ? 0 : 2;
      return sign + val.toFixed(decimals).replace(".", ",") + "%";
    }
    if (fmt === "percent_plain") {
      const decimals = compact ? 0 : 2;
      return val.toFixed(decimals).replace(".", ",") + "%";
    }
    return FMT_NUM.format(val);
  }

  function formatAxisDateLabel(raw) {
    if (!raw) return "";
    if (/^\d{4}-\d{2}$/.test(raw)) {
      const [y, m] = raw.split("-");
      return MONTHS_PT[parseInt(m, 10) - 1] + "/" + y.slice(2);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const [y, m] = raw.split("-");
      return MONTHS_PT[parseInt(m, 10) - 1] + "/" + y.slice(2);
    }
    return raw;
  }

  function formatTooltipDateLabel(raw) {
    if (!raw) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const [y, m, d] = raw.split("-");
      return `${d}/${m}/${y}`;
    }
    return formatAxisDateLabel(raw);
  }

  function el(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function htmlEl(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function niceTicks(minV, maxV, count) {
    if (minV === maxV) return [minV];
    const span = maxV - minV;
    const rawStep = span / Math.max(2, count - 1);
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / mag;
    let step = mag;
    if (norm > 5) step = 10 * mag;
    else if (norm > 2) step = 5 * mag;
    else if (norm > 1) step = 2 * mag;

    const ticks = [];
    const start = Math.ceil(minV / step) * step;
    for (let v = start; v <= maxV + step * 0.001; v += step) {
      ticks.push(Number(v.toFixed(6)));
    }
    return ticks;
  }

  function createTooltip(mount) {
    const tip = htmlEl("div", "tufte-tooltip");
    mount.appendChild(tip);
    return tip;
  }

  function positionTooltip(tip, mount, xPx, yPx) {
    const box = mount.getBoundingClientRect();
    const tipW = tip.offsetWidth || 180;
    const tipH = tip.offsetHeight || 80;
    let left = xPx + 14;
    if (left + tipW > box.width - 4) {
      left = Math.max(4, xPx - tipW - 14);
    }
    let top = Math.max(4, Math.min(yPx - tipH / 2, box.height - tipH - 4));
    tip.style.left = left + "px";
    tip.style.top = top + "px";
    tip.style.opacity = "1";
  }

  function hideTooltip(tip) {
    tip.style.opacity = "0";
  }

  /* ========================================================================
     1. LINE CHART (Range-Frame + Direct End-of-Line Labeling + Crosshair)
     ======================================================================== */
  function renderLineChart(mount, spec) {
    mount.innerHTML = "";
    const width = Math.max(300, mount.clientWidth || 720);
    const compact = width < 580;
    const height = compact ? 275 : 325;

    const seriesList = spec.series || [];
    const xLabels = spec.xLabels || [];
    const n = xLabels.length;
    if (!n || !seriesList.length) return;

    const legend = htmlEl("div", "tufte-legend");
    if (!compact) legend.style.display = "none";
    mount.appendChild(legend);

    const allVals = [];
    seriesList.forEach((s) => (s.values || []).forEach((v) => v !== null && v !== undefined && allVals.push(v)));
    (spec.referenceLines || []).forEach((r) => allVals.push(r.value));

    const dataMin = Math.min(...allVals);
    const dataMax = Math.max(...allVals);
    const rawMin = spec.yMinZero ? Math.min(0, dataMin) : dataMin;
    const rawMax = spec.yMaxZero ? Math.max(0, dataMax) : dataMax;
    const padSpan = (rawMax - rawMin) * 0.06 || 1;
    const yLo = spec.yMinZero ? Math.min(0, rawMin) : rawMin - padSpan;
    const yHi = spec.yMaxZero ? Math.max(0, rawMax) + padSpan * 0.35 : rawMax + padSpan;

    const margin = {
      top: spec.annotations && spec.annotations.length ? 22 : 12,
      right: compact ? 14 : 186,
      bottom: 28,
      left: 58,
    };
    const plotW = Math.max(120, width - margin.left - margin.right);
    const plotH = Math.max(120, height - margin.top - margin.bottom);

    const xScale = (i) => margin.left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const yScale = (v) => margin.top + plotH - ((v - yLo) / (yHi - yLo)) * plotH;

    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, width, height });
    mount.appendChild(svg);
    const tip = createTooltip(mount);

    (spec.referenceLines || []).forEach((ref) => {
      const y = yScale(ref.value);
      const col = resolveColor(ref.colorToken, 4);
      svg.appendChild(
        el("line", {
          x1: margin.left,
          x2: margin.left + plotW,
          y1: y,
          y2: y,
          stroke: col,
          "stroke-width": 1,
          "stroke-dasharray": "3,4",
          opacity: 0.65,
        })
      );
      svg.appendChild(
        el(
          "text",
          { x: margin.left + 4, y: y - 5, class: "tufte-anno-text", fill: col },
          ref.label
        )
      );
    });

    (spec.annotations || []).forEach((ann) => {
      const idx = xLabels.indexOf(ann.x);
      if (idx < 0) return;
      const x = xScale(idx);
      svg.appendChild(
        el("line", {
          x1: x,
          x2: x,
          y1: margin.top - 4,
          y2: margin.top + plotH,
          stroke: "var(--tc-axis)",
          "stroke-width": 1,
          "stroke-dasharray": "2,3",
          opacity: 0.75,
        })
      );
      const anchor = idx > n * 0.7 ? "end" : "start";
      const dx = idx > n * 0.7 ? -5 : 5;
      svg.appendChild(
        el(
          "text",
          { x: x + dx, y: margin.top + 8, "text-anchor": anchor, class: "tufte-anno-text" },
          ann.label
        )
      );
    });

    // Range-frame Y axis
    const yFrameMin = spec.yMinZero ? yLo : dataMin;
    const yFrameMax = spec.yMaxZero ? 0 : dataMax;
    svg.appendChild(
      el("line", {
        x1: margin.left - 8,
        x2: margin.left - 8,
        y1: yScale(yFrameMax),
        y2: yScale(yFrameMin),
        stroke: "var(--tc-axis)",
        "stroke-width": 1,
      })
    );

    niceTicks(yFrameMin, yFrameMax, 4).forEach((tv) => {
      const y = yScale(tv);
      svg.appendChild(
        el("line", {
          x1: margin.left - 12,
          x2: margin.left - 8,
          y1: y,
          y2: y,
          stroke: "var(--tc-axis)",
          "stroke-width": 1,
        })
      );
      svg.appendChild(
        el(
          "text",
          { x: margin.left - 15, y: y + 3.5, "text-anchor": "end", class: "tufte-axis-text" },
          formatValue(tv, spec.format, true)
        )
      );
    });

    // Range-frame X axis
    svg.appendChild(
      el("line", {
        x1: xScale(0),
        x2: xScale(n - 1),
        y1: margin.top + plotH + 8,
        y2: margin.top + plotH + 8,
        stroke: "var(--tc-axis)",
        "stroke-width": 1,
      })
    );

    const stepX = n <= 8 ? 1 : Math.max(1, Math.round((n - 1) / (compact ? 3 : 5)));
    const xTickIndices = [];
    for (let i = 0; i < n; i += stepX) xTickIndices.push(i);
    if (xTickIndices[xTickIndices.length - 1] !== n - 1) {
      if (n - 1 - xTickIndices[xTickIndices.length - 1] < stepX * 0.45) xTickIndices.pop();
      xTickIndices.push(n - 1);
    }
    xTickIndices.forEach((i) => {
      const x = xScale(i);
      svg.appendChild(
        el("line", {
          x1: x,
          x2: x,
          y1: margin.top + plotH + 8,
          y2: margin.top + plotH + 12,
          stroke: "var(--tc-axis)",
          "stroke-width": 1,
        })
      );
      svg.appendChild(
        el(
          "text",
          {
            x,
            y: margin.top + plotH + 24,
            "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle",
            class: "tufte-axis-text",
          },
          formatAxisDateLabel(xLabels[i])
        )
      );
    });

    const seriesGroups = [];
    const endLabels = [];

    seriesList.forEach((s, sIdx) => {
      const col = resolveColor(s.colorToken, sIdx);
      const g = el("g", { class: "tufte-series-group", "data-series": s.id || sIdx });
      const pts = [];
      (s.values || []).forEach((v, i) => {
        if (v !== null && v !== undefined) pts.push([xScale(i), yScale(v), v]);
      });
      if (!pts.length) return;

      const d = pts.map((p, i) => (i === 0 ? "M" : "L") + p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ");
      g.appendChild(
        el("path", {
          d,
          fill: "none",
          stroke: col,
          "stroke-width": s.strokeWidth || (s.dashed ? 1.4 : 2.0),
          "stroke-dasharray": s.dashed ? "4,4" : null,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        })
      );

      const last = pts[pts.length - 1];
      if (!s.dashed) {
        g.appendChild(el("circle", { cx: last[0], cy: last[1], r: 3.2, fill: col }));
      }

      svg.appendChild(g);
      seriesGroups.push({ id: s.id || String(sIdx), group: g, color: col, series: s });
      endLabels.push({
        id: s.id || String(sIdx),
        group: g,
        color: col,
        label: s.label,
        lastVal: last[2],
        yRaw: last[1],
        xEnd: last[0],
      });

      const legItem = htmlEl("span", "tufte-legend-item");
      const sw = htmlEl("span", "tufte-legend-swatch");
      sw.style.backgroundColor = col;
      if (s.dashed) sw.style.borderTop = "2px dashed " + col;
      legItem.appendChild(sw);
      legItem.appendChild(htmlEl("span", "", s.label));
      legItem.appendChild(htmlEl("span", "tufte-legend-val", formatValue(last[2], spec.format, !spec.yMaxZero)));
      legend.appendChild(legItem);
    });

    function setFocus(activeId) {
      seriesGroups.forEach((sg) => {
        sg.group.style.opacity = !activeId || sg.id === activeId ? "1" : "0.22";
      });
    }

    if (!compact) {
      endLabels.sort((a, b) => a.yRaw - b.yRaw);
      const minGap = 15;
      for (let i = 1; i < endLabels.length; i++) {
        if (endLabels[i].yRaw - endLabels[i - 1].yRaw < minGap) {
          endLabels[i].yRaw = endLabels[i - 1].yRaw + minGap;
        }
      }
      const maxY = margin.top + plotH;
      if (endLabels.length && endLabels[endLabels.length - 1].yRaw > maxY) {
        endLabels[endLabels.length - 1].yRaw = maxY;
        for (let i = endLabels.length - 2; i >= 0; i--) {
          if (endLabels[i + 1].yRaw - endLabels[i].yRaw < minGap) {
            endLabels[i].yRaw = endLabels[i + 1].yRaw - minGap;
          }
        }
      }

      endLabels.forEach((lbl) => {
        const textG = el("g", { style: "cursor:pointer" });
        textG.appendChild(
          el(
            "text",
            { x: lbl.xEnd + 9, y: lbl.yRaw + 3.5, fill: lbl.color, class: "tufte-label-text" },
            lbl.label
          )
        );
        textG.appendChild(
          el(
            "text",
            { x: width - 2, y: lbl.yRaw + 3.5, "text-anchor": "end", fill: lbl.color, class: "tufte-value-text" },
            formatValue(lbl.lastVal, spec.format, !spec.yMaxZero)
          )
        );
        textG.addEventListener("mouseenter", () => setFocus(lbl.id));
        textG.addEventListener("mouseleave", () => setFocus(null));
        lbl.group.appendChild(textG);
      });
    }

    const hoverLayer = el("g", { style: "pointer-events:none; opacity:0" });
    const crosshair = el("line", {
      y1: margin.top,
      y2: margin.top + plotH,
      stroke: "var(--tc-axis)",
      "stroke-width": 1,
      "stroke-dasharray": "2,2",
    });
    hoverLayer.appendChild(crosshair);

    const hoverDots = seriesList.map((s, sIdx) => {
      const dot = el("circle", {
        r: 4,
        fill: resolveColor(s.colorToken, sIdx),
        stroke: "var(--tc-surface-tip)",
        "stroke-width": 1.5,
      });
      hoverLayer.appendChild(dot);
      return dot;
    });
    svg.appendChild(hoverLayer);

    const overlay = el("rect", {
      x: margin.left,
      y: margin.top,
      width: plotW,
      height: plotH,
      fill: "transparent",
      style: "cursor:crosshair",
    });
    svg.appendChild(overlay);

    function handleMove(clientX, clientY) {
      const rect = svg.getBoundingClientRect();
      const relX = clientX - rect.left;
      const ratio = Math.max(0, Math.min(1, (relX - margin.left) / plotW));
      const idx = Math.round(ratio * (n - 1));
      const x = xScale(idx);

      crosshair.setAttribute("x1", x);
      crosshair.setAttribute("x2", x);
      hoverLayer.style.opacity = "1";

      tip.innerHTML = "";
      tip.appendChild(htmlEl("div", "tufte-tooltip-title", formatTooltipDateLabel(xLabels[idx])));

      const rows = [];
      seriesList.forEach((s, sIdx) => {
        const v = (s.values || [])[idx];
        const dot = hoverDots[sIdx];
        if (v === null || v === undefined) {
          dot.style.opacity = "0";
          return;
        }
        dot.style.opacity = "1";
        dot.setAttribute("cx", x);
        dot.setAttribute("cy", yScale(v));
        rows.push({ label: s.label, val: v, color: resolveColor(s.colorToken, sIdx) });
      });

      rows.sort((a, b) => b.val - a.val);
      rows.forEach((r) => {
        const row = htmlEl("div", "tufte-tooltip-row");
        const key = htmlEl("span", "tufte-tooltip-key");
        const sw = htmlEl("span", "tufte-legend-swatch is-dot");
        sw.style.backgroundColor = r.color;
        key.appendChild(sw);
        key.appendChild(document.createTextNode(r.label));
        row.appendChild(key);
        row.appendChild(htmlEl("span", "tufte-tooltip-val", formatValue(r.val, spec.format, false)));
        tip.appendChild(row);
      });

      positionTooltip(tip, mount, x, clientY - rect.top);
    }

    overlay.addEventListener("mousemove", (e) => handleMove(e.clientX, e.clientY));
    overlay.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches && e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
      },
      { passive: true }
    );
    overlay.addEventListener("mouseleave", () => {
      hoverLayer.style.opacity = "0";
      hideTooltip(tip);
    });
  }

  /* ========================================================================
     2. STACKED BAR CHART
     ======================================================================== */
  function renderStackedBarChart(mount, spec) {
    mount.innerHTML = "";
    const width = Math.max(300, mount.clientWidth || 720);
    const compact = width < 560;
    const height = compact ? 250 : 285;

    const xLabels = spec.xLabels || [];
    const seriesList = spec.series || [];
    const n = xLabels.length;
    if (!n || !seriesList.length) return;

    const legend = htmlEl("div", "tufte-legend");
    mount.appendChild(legend);
    seriesList.forEach((s, sIdx) => {
      const col = resolveColor(s.colorToken, sIdx);
      const item = htmlEl("span", "tufte-legend-item");
      const sw = htmlEl("span", "tufte-legend-swatch is-dot");
      sw.style.backgroundColor = col;
      item.appendChild(sw);
      item.appendChild(htmlEl("span", "", s.label));
      legend.appendChild(item);
    });

    const totals = xLabels.map((_, i) =>
      seriesList.reduce((acc, s) => acc + ((s.values && s.values[i]) || 0), 0)
    );
    const dataMax = Math.max(...totals, 1);

    const margin = { top: 10, right: 10, bottom: 28, left: 52 };
    const plotW = Math.max(120, width - margin.left - margin.right);
    const plotH = Math.max(120, height - margin.top - margin.bottom);

    const slotW = plotW / n;
    const barW = Math.max(2, slotW * 0.72);
    const yScale = (v) => margin.top + plotH - (v / (dataMax * 1.06)) * plotH;

    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, width, height });
    mount.appendChild(svg);
    const tip = createTooltip(mount);

    svg.appendChild(
      el("line", {
        x1: margin.left - 8,
        x2: margin.left - 8,
        y1: yScale(dataMax),
        y2: yScale(0),
        stroke: "var(--tc-axis)",
        "stroke-width": 1,
      })
    );
    niceTicks(0, dataMax, 4).forEach((tv) => {
      const y = yScale(tv);
      svg.appendChild(
        el("line", { x1: margin.left - 12, x2: margin.left - 8, y1: y, y2: y, stroke: "var(--tc-axis)", "stroke-width": 1 })
      );
      svg.appendChild(
        el("text", { x: margin.left - 15, y: y + 3.5, "text-anchor": "end", class: "tufte-axis-text" }, formatValue(tv, spec.format, true))
      );
    });

    svg.appendChild(
      el("line", { x1: margin.left, x2: margin.left + plotW, y1: margin.top + plotH, y2: margin.top + plotH, stroke: "var(--tc-axis)", "stroke-width": 1 })
    );

    const stepX = n <= 12 ? 2 : Math.max(1, Math.round(n / (compact ? 4 : 6)));
    for (let i = 0; i < n; i += stepX) {
      const cx = margin.left + i * slotW + slotW / 2;
      svg.appendChild(
        el("text", { x: cx, y: margin.top + plotH + 18, "text-anchor": "middle", class: "tufte-axis-text" }, formatAxisDateLabel(xLabels[i]))
      );
    }

    const colGroups = [];
    for (let i = 0; i < n; i++) {
      const g = el("g", { style: "cursor:pointer; transition: opacity 0.12s ease" });
      const x = margin.left + i * slotW + (slotW - barW) / 2;
      let acc = 0;
      seriesList.forEach((s, sIdx) => {
        const v = (s.values && s.values[i]) || 0;
        if (v <= 0) return;
        const yTop = yScale(acc + v);
        const yBot = yScale(acc);
        g.appendChild(
          el("rect", { x, y: yTop, width: barW, height: Math.max(0.5, yBot - yTop), fill: resolveColor(s.colorToken, sIdx), rx: 1 })
        );
        acc += v;
      });
      g.appendChild(el("rect", { x: margin.left + i * slotW, y: margin.top, width: slotW, height: plotH, fill: "transparent" }));
      svg.appendChild(g);
      colGroups.push(g);

      g.addEventListener("mouseenter", (e) => {
        colGroups.forEach((cg, idx) => (cg.style.opacity = idx === i ? "1" : "0.35"));
        tip.innerHTML = "";
        tip.appendChild(htmlEl("div", "tufte-tooltip-title", formatTooltipDateLabel(xLabels[i])));
        seriesList.forEach((s, sIdx) => {
          const v = (s.values && s.values[i]) || 0;
          if (v <= 0) return;
          const row = htmlEl("div", "tufte-tooltip-row");
          const key = htmlEl("span", "tufte-tooltip-key");
          const sw = htmlEl("span", "tufte-legend-swatch is-dot");
          sw.style.backgroundColor = resolveColor(s.colorToken, sIdx);
          key.appendChild(sw);
          key.appendChild(document.createTextNode(s.id || s.label));
          row.appendChild(key);
          row.appendChild(htmlEl("span", "tufte-tooltip-val", formatValue(v, spec.format, false)));
          tip.appendChild(row);
        });
        const rect = svg.getBoundingClientRect();
        positionTooltip(tip, mount, x + barW / 2, e.clientY - rect.top);
      });
      g.addEventListener("mouseleave", () => {
        colGroups.forEach((cg) => (cg.style.opacity = "1"));
        hideTooltip(tip);
      });
    }
  }

  /* ========================================================================
     3. DOT-BAR / CLEVELAND COMPARISON CHART
     ======================================================================== */
  function renderDotBarChart(mount, spec) {
    mount.innerHTML = "";
    const width = Math.max(300, mount.clientWidth || 720);
    const compact = width < 520;
    const items = spec.items || [];
    if (!items.length) return;

    const rowH = 44;
    const margin = { top: 14, right: compact ? 36 : 56, bottom: 28, left: compact ? 115 : 155 };
    const height = margin.top + margin.bottom + items.length * rowH;
    const plotW = Math.max(100, width - margin.left - margin.right);

    const seenSeries = new Map();
    items.forEach((it) => {
      (it.values || []).forEach((v, idx) => {
        if (!seenSeries.has(v.series)) seenSeries.set(v.series, resolveColor(v.colorToken, idx));
      });
    });

    const legend = htmlEl("div", "tufte-legend");
    mount.appendChild(legend);
    seenSeries.forEach((col, name) => {
      const item = htmlEl("span", "tufte-legend-item");
      const sw = htmlEl("span", "tufte-legend-swatch is-dot");
      sw.style.backgroundColor = col;
      item.appendChild(sw);
      item.appendChild(htmlEl("span", "", name));
      legend.appendChild(item);
    });

    const allVals = [0];
    items.forEach((it) => (it.values || []).forEach((v) => allVals.push(v.value)));
    const minV = Math.min(...allVals);
    const maxV = Math.max(...allVals);
    const pad = (maxV - minV) * 0.14 || 5;
    const xLo = minV < 0 ? minV - pad : 0;
    const xHi = maxV + pad;
    const xScale = (v) => margin.left + ((v - xLo) / (xHi - xLo)) * plotW;

    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, width, height });
    mount.appendChild(svg);

    const xZero = xScale(0);
    svg.appendChild(
      el("line", {
        x1: xZero,
        x2: xZero,
        y1: margin.top - 4,
        y2: height - margin.bottom + 4,
        stroke: "var(--tc-axis)",
        "stroke-width": 1,
        "stroke-dasharray": "2,3",
      })
    );

    svg.appendChild(
      el("line", {
        x1: xScale(minV),
        x2: xScale(maxV),
        y1: height - margin.bottom + 6,
        y2: height - margin.bottom + 6,
        stroke: "var(--tc-axis)",
        "stroke-width": 1,
      })
    );
    niceTicks(minV, maxV, 4).forEach((tv) => {
      const x = xScale(tv);
      svg.appendChild(el("line", { x1: x, x2: x, y1: height - margin.bottom + 6, y2: height - margin.bottom + 10, stroke: "var(--tc-axis)", "stroke-width": 1 }));
      svg.appendChild(el("text", { x, y: height - margin.bottom + 22, "text-anchor": "middle", class: "tufte-axis-text" }, formatValue(tv, spec.format, true)));
    });

    items.forEach((it, rIdx) => {
      const cy = margin.top + rIdx * rowH + rowH / 2;
      const vals = it.values || [];
      svg.appendChild(el("text", { x: margin.left - 12, y: cy + 4, "text-anchor": "end", fill: "var(--tc-ink)", class: "tufte-label-text" }, it.label));

      const rowXs = vals.map((v) => xScale(v.value));
      if (rowXs.length >= 2) {
        svg.appendChild(el("line", { x1: Math.min(...rowXs), x2: Math.max(...rowXs), y1: cy, y2: cy, stroke: "var(--tc-axis)", "stroke-width": 1.4, opacity: 0.55 }));
      } else if (rowXs.length === 1) {
        svg.appendChild(el("line", { x1: xZero, x2: rowXs[0], y1: cy, y2: cy, stroke: resolveColor(vals[0].colorToken, 0), "stroke-width": 2, opacity: 0.65 }));
      }

      const sorted = [...vals].sort((a, b) => a.value - b.value);
      sorted.forEach((v, vIdx) => {
        const x = xScale(v.value);
        const col = resolveColor(v.colorToken, vIdx);
        svg.appendChild(el("circle", { cx: x, cy, r: 5, fill: col, stroke: "var(--tc-surface-tip)", "stroke-width": 1.2 }));
        const placeLeft = sorted.length > 1 && vIdx === 0 && xScale(sorted[1].value) - x < 64;
        svg.appendChild(
          el("text", { x: x + (placeLeft ? -9 : 9), y: cy + 3.5, "text-anchor": placeLeft ? "end" : "start", fill: col, class: "tufte-value-text" }, formatValue(v.value, spec.format, false))
        );
      });
    });
  }

  /* ========================================================================
     4. SCATTER CHART (Range-Frame + Direct Point Labels + Drop-lines Hover)
     ======================================================================== */
  function renderScatterChart(mount, spec) {
    mount.innerHTML = "";
    const width = Math.max(300, mount.clientWidth || 720);
    const compact = width < 540;
    const height = compact ? 290 : 330;

    const points = spec.points || [];
    if (!points.length) return;

    const xVals = points.map((p) => p.x);
    const yVals = points.map((p) => p.y);
    (spec.referenceLines || []).forEach((r) => {
      if (r.axis === "x") xVals.push(r.value);
      else yVals.push(r.value);
    });

    const dataXMin = Math.min(...xVals);
    const dataXMax = Math.max(...xVals);
    const dataYMin = Math.min(...yVals);
    const dataYMax = Math.max(...yVals);

    const xSpan = dataXMax - dataXMin || 1;
    const ySpan = dataYMax - dataYMin || 1;
    const xLo = spec.xMinZero ? Math.min(0, dataXMin) : dataXMin - xSpan * 0.08;
    const xHi = dataXMax + xSpan * 0.14;
    const yLo = spec.yMinZero ? Math.min(0, dataYMin) : dataYMin - ySpan * 0.08;
    const yHi = dataYMax + ySpan * 0.12;

    const margin = { top: 18, right: compact ? 24 : 44, bottom: 44, left: 58 };
    const plotW = Math.max(120, width - margin.left - margin.right);
    const plotH = Math.max(120, height - margin.top - margin.bottom);

    const xScale = (v) => margin.left + ((v - xLo) / (xHi - xLo)) * plotW;
    const yScale = (v) => margin.top + plotH - ((v - yLo) / (yHi - yLo)) * plotH;

    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, width, height });
    mount.appendChild(svg);
    const tip = createTooltip(mount);

    // Reference lines
    (spec.referenceLines || []).forEach((ref) => {
      const col = resolveColor(ref.colorToken, 4);
      if (ref.axis === "x") {
        const x = xScale(ref.value);
        svg.appendChild(el("line", { x1: x, x2: x, y1: margin.top, y2: margin.top + plotH, stroke: col, "stroke-width": 1, "stroke-dasharray": "3,4", opacity: 0.7 }));
        svg.appendChild(el("text", { x: x + 4, y: margin.top + 10, class: "tufte-anno-text", fill: col }, ref.label));
      } else {
        const y = yScale(ref.value);
        svg.appendChild(el("line", { x1: margin.left, x2: margin.left + plotW, y1: y, y2: y, stroke: col, "stroke-width": 1, "stroke-dasharray": "3,4", opacity: 0.7 }));
        svg.appendChild(el("text", { x: margin.left + plotW, y: y - 5, "text-anchor": "end", class: "tufte-anno-text", fill: col }, ref.label));
      }
    });

    // Range-frame Y axis
    const yFrameMin = spec.yMinZero ? yLo : dataYMin;
    svg.appendChild(el("line", { x1: margin.left - 8, x2: margin.left - 8, y1: yScale(dataYMax), y2: yScale(yFrameMin), stroke: "var(--tc-axis)", "stroke-width": 1 }));
    niceTicks(yFrameMin, dataYMax, 4).forEach((tv) => {
      const y = yScale(tv);
      svg.appendChild(el("line", { x1: margin.left - 12, x2: margin.left - 8, y1: y, y2: y, stroke: "var(--tc-axis)", "stroke-width": 1 }));
      svg.appendChild(el("text", { x: margin.left - 15, y: y + 3.5, "text-anchor": "end", class: "tufte-axis-text" }, formatValue(tv, spec.yFormat || "percent_plain", true)));
    });
    if (spec.yLabel) {
      svg.appendChild(
        el("text", { x: margin.left - 8, y: margin.top - 6, "text-anchor": "start", class: "tufte-axis-title" }, spec.yLabel)
      );
    }

    // Range-frame X axis
    const xFrameMin = spec.xMinZero ? xLo : dataXMin;
    svg.appendChild(el("line", { x1: xScale(xFrameMin), x2: xScale(dataXMax), y1: margin.top + plotH + 8, y2: margin.top + plotH + 8, stroke: "var(--tc-axis)", "stroke-width": 1 }));
    niceTicks(xFrameMin, dataXMax, 4).forEach((tv) => {
      const x = xScale(tv);
      svg.appendChild(el("line", { x1: x, x2: x, y1: margin.top + plotH + 8, y2: margin.top + plotH + 12, stroke: "var(--tc-axis)", "stroke-width": 1 }));
      svg.appendChild(el("text", { x, y: margin.top + plotH + 24, "text-anchor": "middle", class: "tufte-axis-text" }, formatValue(tv, spec.xFormat || "percent_plain", true)));
    });
    if (spec.xLabel) {
      svg.appendChild(
        el("text", { x: margin.left + plotW / 2, y: height - 4, "text-anchor": "middle", class: "tufte-axis-title" }, spec.xLabel)
      );
    }

    // Drop-lines for hover
    const dropGroup = el("g", { style: "pointer-events:none; opacity:0" });
    const dropX = el("line", { stroke: "var(--tc-axis)", "stroke-width": 1, "stroke-dasharray": "2,2" });
    const dropY = el("line", { stroke: "var(--tc-axis)", "stroke-width": 1, "stroke-dasharray": "2,2" });
    dropGroup.appendChild(dropX);
    dropGroup.appendChild(dropY);
    svg.appendChild(dropGroup);

    // Points & collision-safe direct labels
    const placedBoxes = [];
    points.forEach((pt, idx) => {
      const cx = xScale(pt.x);
      const cy = yScale(pt.y);
      const col = resolveColor(pt.colorToken, idx);

      const g = el("g", { style: "cursor:pointer" });
      const circle = el("circle", { cx, cy, r: 5.5, fill: col, stroke: "var(--tc-surface-tip)", "stroke-width": 1.5 });
      g.appendChild(circle);

      // Choose label placement avoiding overlaps and right overflow
      let dx = 9;
      let dy = -6;
      let anchor = "start";
      if (cx > margin.left + plotW * 0.78) {
        dx = -9;
        anchor = "end";
      }
      for (const box of placedBoxes) {
        if (Math.abs(cx + dx - box.x) < 70 && Math.abs(cy + dy - box.y) < 16) {
          dy = 14;
        }
      }
      placedBoxes.push({ x: cx + dx, y: cy + dy });

      g.appendChild(
        el("text", { x: cx + dx, y: cy + dy, "text-anchor": anchor, fill: col, class: "tufte-label-text" }, pt.label)
      );

      // Invisible larger hit target
      g.appendChild(el("circle", { cx, cy, r: 16, fill: "transparent" }));
      svg.appendChild(g);

      g.addEventListener("mouseenter", (e) => {
        circle.setAttribute("r", "7");
        dropX.setAttribute("x1", cx);
        dropX.setAttribute("x2", cx);
        dropX.setAttribute("y1", cy);
        dropX.setAttribute("y2", margin.top + plotH + 8);
        dropY.setAttribute("x1", margin.left - 8);
        dropY.setAttribute("x2", cx);
        dropY.setAttribute("y1", cy);
        dropY.setAttribute("y2", cy);
        dropGroup.style.opacity = "1";

        tip.innerHTML = "";
        tip.appendChild(htmlEl("div", "tufte-tooltip-title", pt.label));

        const baseRows = [
          ["Retorno a.a.", formatValue(pt.y, spec.yFormat || "percent_plain", false)],
          ["Volatilidade a.a.", formatValue(pt.x, spec.xFormat || "percent_plain", false)],
        ];
        if (pt.meta) {
          for (const [mk, mv] of Object.entries(pt.meta)) {
            baseRows.push([mk, String(mv)]);
          }
        }
        baseRows.forEach(([k, v]) => {
          const row = htmlEl("div", "tufte-tooltip-row");
          row.appendChild(htmlEl("span", "tufte-tooltip-key", k));
          row.appendChild(htmlEl("span", "tufte-tooltip-val", v));
          tip.appendChild(row);
        });

        const rect = svg.getBoundingClientRect();
        positionTooltip(tip, mount, cx, e.clientY - rect.top);
      });
      g.addEventListener("mouseleave", () => {
        circle.setAttribute("r", "5.5");
        dropGroup.style.opacity = "0";
        hideTooltip(tip);
      });
    });
  }

  /* ========================================================================
     Bootstrap & ResizeObserver
     ======================================================================== */
  function drawSpec(mount, spec) {
    if (spec.type === "line") renderLineChart(mount, spec);
    else if (spec.type === "stacked-bar") renderStackedBarChart(mount, spec);
    else if (spec.type === "dot-bar") renderDotBarChart(mount, spec);
    else if (spec.type === "scatter") renderScatterChart(mount, spec);
    else {
      mount.innerHTML = `<div class="tufte-error">Tipo de gráfico não suportado: ${spec.type}</div>`;
    }
  }

  async function initMount(mount) {
    const src = mount.getAttribute("data-tufte-src");
    if (!src) return;
    try {
      const resp = await fetch(src);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const spec = await resp.json();
      drawSpec(mount, spec);

      if (typeof ResizeObserver !== "undefined") {
        let timer = null;
        let lastW = mount.clientWidth;
        const ro = new ResizeObserver(() => {
          if (Math.abs(mount.clientWidth - lastW) < 12) return;
          lastW = mount.clientWidth;
          clearTimeout(timer);
          timer = setTimeout(() => drawSpec(mount, spec), 90);
        });
        ro.observe(mount);
      }
    } catch (err) {
      mount.innerHTML = `<div class="tufte-error">Não foi possível carregar o gráfico (${err.message}).</div>`;
    }
  }

  function boot() {
    document.querySelectorAll("[data-tufte-src]").forEach(initMount);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
