(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) { el.setAttribute(key, attrs[key]); });
    }
    return el;
  }

  function drawRadar(dims, container, legend) {
    var n = dims.length;
    if (!n) {
      container.innerHTML = '<p class="ability-empty">还没有题解数据</p>';
      return;
    }

    var maxCount = 0;
    dims.forEach(function (d) { if (d.count > maxCount) maxCount = d.count; });
    var maxScale = Math.max(2, maxCount);
    var rings = 4;
    var width = 380, height = 300;
    var cx = 190, cy = 144, radius = 86;

    var svg = svgEl("svg", { viewBox: "0 0 " + width + " " + height, role: "img", "aria-label": "算法能力维度雷达图" });

    function point(i, ratio) {
      var angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
    }

    // 网格圈
    for (var r = 1; r <= rings; r++) {
      var ringPoints = [];
      for (var i = 0; i < n; i++) {
        var p = point(i, r / rings);
        ringPoints.push(p[0].toFixed(1) + "," + p[1].toFixed(1));
      }
      svg.appendChild(svgEl("polygon", { points: ringPoints.join(" "), "class": "radar-ring" + (r === rings ? " radar-ring-outer" : "") }));
    }

    // 轴线
    for (var a = 0; a < n; a++) {
      var end = point(a, 1);
      svg.appendChild(svgEl("line", { x1: cx, y1: cy, x2: end[0].toFixed(1), y2: end[1].toFixed(1), "class": "radar-axis" }));
    }

    // 数据多边形
    var dataPoints = [];
    for (var d = 0; d < n; d++) {
      var ratio = Math.min(1, dims[d].count / maxScale);
      var dp = point(d, ratio);
      dataPoints.push(dp[0].toFixed(1) + "," + dp[1].toFixed(1));
    }
    svg.appendChild(svgEl("polygon", { points: dataPoints.join(" "), "class": "radar-shape" }));

    // 数据点 + 标签
    for (var k = 0; k < n; k++) {
      var item = dims[k];
      var lit = item.count > 0;
      var angle = -Math.PI / 2 + (k * 2 * Math.PI) / n;
      var lx = cx + Math.cos(angle) * (radius + 24);
      var ly = cy + Math.sin(angle) * (radius + 18);

      if (lit) {
        var dotPos = point(k, Math.min(1, item.count / maxScale));
        var dot = svgEl("circle", { cx: dotPos[0].toFixed(1), cy: dotPos[1].toFixed(1), r: 4, "class": "radar-dot" });
        var title = svgEl("title");
        title.textContent = item.name + "：" + item.count + " 道题";
        dot.appendChild(title);
        svg.appendChild(dot);
      }

      var label = svgEl("text", { x: lx.toFixed(1), y: ly.toFixed(1), "class": "radar-label" + (lit ? " is-lit" : "") });
      label.setAttribute("text-anchor", Math.cos(angle) > 0.28 ? "start" : (Math.cos(angle) < -0.28 ? "end" : "middle"));
      label.setAttribute("dominant-baseline", "middle");
      label.textContent = item.name;
      svg.appendChild(label);
    }

    container.appendChild(svg);

    if (legend) {
      container.setAttribute("data-drawn", "1");
      dims.forEach(function (item) {
        var row = document.createElement("div");
        row.className = "ability-row" + (item.count > 0 ? " is-lit" : "");
        var name = document.createElement("span");
        name.className = "ability-name";
        name.textContent = item.name;
        var track = document.createElement("span");
        track.className = "ability-track";
        var fill = document.createElement("span");
        fill.className = "ability-fill";
        fill.style.width = Math.min(100, (item.count / maxScale) * 100) + "%";
        track.appendChild(fill);
        var val = document.createElement("span");
        val.className = "ability-val";
        val.textContent = String(item.count);
        row.appendChild(name);
        row.appendChild(track);
        row.appendChild(val);
        row.title = item.name + "：" + item.count + " 道题";
        legend.appendChild(row);
      });
    }
  }

  function initRadar() {
    var dataEl = document.getElementById("ability-data");
    var container = document.querySelector("[data-ability-chart]");
    if (!dataEl || !container) return;
    var legend = document.querySelector("[data-ability-legend]");
    var dims = [];
    try { dims = JSON.parse(dataEl.textContent || "[]"); } catch (e) { dims = []; }
    drawRadar(dims, container, legend);
  }

  function initFilters() {
    var root = document.querySelector(".solutions-dashboard");
    if (!root) return;
    var items = Array.prototype.slice.call(root.querySelectorAll(".solution-item"));
    var empty = root.querySelector("[data-solutions-empty]");
    var countEl = root.querySelector("[data-visible-count]");
    var state = { difficulty: "全部", platform: "全部", topic: "全部", status: "全部" };

    function apply() {
      var shown = 0;
      items.forEach(function (item) {
        var topics = (item.getAttribute("data-topics") || "").split("|").filter(Boolean);
        var status = "";
        try { status = localStorage.getItem("dsh-solution-status:" + (item.getAttribute("data-permalink") || "")) || ""; } catch (e) { status = ""; }
        var ok = (state.difficulty === "全部" || item.getAttribute("data-difficulty") === state.difficulty)
          && (state.platform === "全部" || item.getAttribute("data-platform") === state.platform)
          && (state.topic === "全部" || topics.indexOf(state.topic) !== -1)
          && (state.status === "全部" || status === state.status);
        item.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = String(shown);
      if (empty) empty.hidden = shown > 0;
    }

    function setFilter(group, value) {
      state[group] = value;
      var row = root.querySelector('[data-filter-group="' + group + '"]');
      if (row) {
        Array.prototype.forEach.call(row.querySelectorAll(".filter-chip"), function (btn) {
          btn.classList.toggle("is-active", btn.getAttribute("data-filter-value") === value);
        });
      }
      Array.prototype.forEach.call(root.querySelectorAll(".cloud-tag"), function (tag) {
        tag.classList.toggle("is-active", group === "topic" && tag.getAttribute("data-cloud-topic") === value);
      });
      apply();
    }

    Array.prototype.forEach.call(root.querySelectorAll("[data-filter-group]"), function (group) {
      group.addEventListener("click", function (ev) {
        var btn = ev.target.closest ? ev.target.closest("button[data-filter-value]") : null;
        if (!btn) return;
        setFilter(group.getAttribute("data-filter-group"), btn.getAttribute("data-filter-value"));
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll("[data-cloud-topic]"), function (tag) {
      tag.addEventListener("click", function () {
        setFilter("topic", tag.getAttribute("data-cloud-topic"));
        var list = document.getElementById("solution-list");
        if (list) list.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    apply();
  }

  function initSolutionStatus() {
    var STORAGE_PREFIX = "dsh-solution-status:";
    var CLASS_MAP = { "待复习": "is-review", "已掌握": "is-mastered", "二刷": "is-redo" };

    function readStatus(key) {
      try { return localStorage.getItem(STORAGE_PREFIX + key) || ""; } catch (e) { return ""; }
    }
    function saveStatus(key, value) {
      try {
        if (value) localStorage.setItem(STORAGE_PREFIX + key, value);
        else localStorage.removeItem(STORAGE_PREFIX + key);
      } catch (e) { /* 浏览器禁用本地存储时忽略 */ }
    }

    // 总览页卡片上的状态角标
    Array.prototype.forEach.call(document.querySelectorAll("[data-solution-card-status]"), function (el) {
      var st = readStatus(el.getAttribute("data-solution-permalink"));
      if (st) {
        el.textContent = st;
        el.className = "solution-card-status " + (CLASS_MAP[st] || "");
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });

    var pickers = Array.prototype.slice.call(document.querySelectorAll("[data-solution-status-picker]"));
    if (!pickers.length) return;
    var key = pickers[0].getAttribute("data-solution-key") || location.pathname;
    var currentBadges = document.querySelectorAll("[data-solution-status-current]");

    function render() {
      var st = readStatus(key);
      pickers.forEach(function (picker) {
        Array.prototype.forEach.call(picker.querySelectorAll("button[data-status]"), function (btn) {
          btn.classList.toggle("is-active", btn.getAttribute("data-status") === st);
        });
      });
      Array.prototype.forEach.call(currentBadges, function (el) {
        el.textContent = st || "未标记";
        el.className = "status-badge" + (st ? " " + (CLASS_MAP[st] || "") : "");
      });
    }

    pickers.forEach(function (picker) {
      picker.addEventListener("click", function (ev) {
        var btn = ev.target.closest ? ev.target.closest("button[data-status]") : null;
        if (!btn) return;
        var value = btn.getAttribute("data-status");
        saveStatus(key, readStatus(key) === value ? "" : value);
        render();
      });
    });

    render();
  }

  function initCodeSwitch() {
    var wrap = document.querySelector("[data-code-switch]");
    if (!wrap) return;
    var blocks = Array.prototype.slice.call(document.querySelectorAll(".post-content .highlight")).filter(function (block) {
      return !!block.querySelector("code[data-lang]");
    });
    var buttons = wrap.querySelectorAll("button[data-code-lang]");

    function apply(lang) {
      blocks.forEach(function (block) {
        var code = block.querySelector("code[data-lang]");
        var blockLang = (code.getAttribute("data-lang") || "").toLowerCase();
        var isPlain = blockLang === "text" || blockLang === "plaintext" || blockLang === "txt";
        block.hidden = !isPlain && lang !== "all" && blockLang !== lang;
      });
      Array.prototype.forEach.call(buttons, function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-code-lang") === lang);
      });
    }

    wrap.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("button[data-code-lang]") : null;
      if (!btn) return;
      apply(btn.getAttribute("data-code-lang"));
    });

    apply("all");
  }

  function init() {
    initRadar();
    initFilters();
    initSolutionStatus();
    initCodeSwitch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
