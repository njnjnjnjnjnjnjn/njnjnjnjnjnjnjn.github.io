(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var KEYS = {
    statusPrefix: "dsh-solution-status:",
    notePrefix: "dsh-solution-note:",
    favorites: "dsh-solution-favorites",
    lists: "dsh-solution-lists",
    recentViews: "dsh-recent-views",
    recentSearches: "dsh-recent-searches",
    codeLang: "dsh-code-lang",
    codeFont: "dsh-code-font",
    codeWrap: "dsh-code-wrap"
  };
  var STATUS_CLASSES = { "待复习": "is-review", "已掌握": "is-mastered", "二刷": "is-redo" };
  var MANAGED_PREFIXES = ["dsh-solution-", "dsh-code-", "dsh-recent-", "dsh-about-"];

  function readRaw(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function writeRaw(key, value) {
    try {
      if (value === null || value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) { /* 浏览器禁用本地存储时跳过 */ }
  }

  function readJSON(key, fallback) {
    var raw = readRaw(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }

  function writeJSON(key, value) {
    writeRaw(key, JSON.stringify(value));
  }

  function getFavorites() {
    var list = readJSON(KEYS.favorites, []);
    return Array.isArray(list) ? list.filter(function (x) { return typeof x === "string"; }) : [];
  }

  function getLists() {
    var raw = readJSON(KEYS.lists, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (l) { return l && typeof l.id === "string" && typeof l.name === "string"; }).map(function (l) {
      return { id: l.id, name: l.name, items: Array.isArray(l.items) ? l.items.filter(function (x) { return typeof x === "string"; }) : [] };
    });
  }

  function saveLists(lists) {
    writeJSON(KEYS.lists, lists);
  }

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function formatDateTime(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function copyText(text, callback) {
    function fallback() {
      var ok = false;
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      callback(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { callback(true); }, fallback);
    } else {
      fallback();
    }
  }

  function downloadText(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function flashButton(btn, text, ms) {
    if (!btn) return;
    var old = btn.getAttribute("data-original-text") || btn.textContent;
    btn.setAttribute("data-original-text", old);
    btn.textContent = text;
    clearTimeout(btn._flashTimer);
    btn._flashTimer = setTimeout(function () { btn.textContent = old; }, ms || 1600);
  }

  function dispatchCollectionsChanged() {
    try { document.dispatchEvent(new CustomEvent("dsh:collections-changed")); } catch (e) { /* 旧浏览器忽略 */ }
  }

  /* ---------- 雷达图 ---------- */

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    }
    return node;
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

    for (var r = 1; r <= rings; r++) {
      var ringPoints = [];
      for (var i = 0; i < n; i++) {
        var p = point(i, r / rings);
        ringPoints.push(p[0].toFixed(1) + "," + p[1].toFixed(1));
      }
      svg.appendChild(svgEl("polygon", { points: ringPoints.join(" "), "class": "radar-ring" + (r === rings ? " radar-ring-outer" : "") }));
    }

    for (var a = 0; a < n; a++) {
      var end = point(a, 1);
      svg.appendChild(svgEl("line", { x1: cx, y1: cy, x2: end[0].toFixed(1), y2: end[1].toFixed(1), "class": "radar-axis" }));
    }

    var dataPoints = [];
    for (var d = 0; d < n; d++) {
      var ratio = Math.min(1, dims[d].count / maxScale);
      var dp = point(d, ratio);
      dataPoints.push(dp[0].toFixed(1) + "," + dp[1].toFixed(1));
    }
    svg.appendChild(svgEl("polygon", { points: dataPoints.join(" "), "class": "radar-shape" }));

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
        var row = el("div", "ability-row" + (item.count > 0 ? " is-lit" : ""));
        row.appendChild(el("span", "ability-name", item.name));
        var track = el("span", "ability-track");
        var fill = el("span", "ability-fill");
        fill.style.width = Math.min(100, (item.count / maxScale) * 100) + "%";
        track.appendChild(fill);
        row.appendChild(track);
        row.appendChild(el("span", "ability-val", String(item.count)));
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

  /* ---------- 题目筛选、搜索、随机/每日一题 ---------- */

  function initFilters() {
    var root = document.querySelector(".solutions-dashboard");
    if (!root) return;
    var items = Array.prototype.slice.call(root.querySelectorAll(".solution-item"));
    var empty = root.querySelector("[data-solutions-empty]");
    var countEl = root.querySelector("[data-visible-count]");
    var searchInput = root.querySelector("[data-solution-search]");
    var recentWrap = root.querySelector("[data-recent-searches]");
    var recentList = root.querySelector("[data-recent-searches-list]");
    var state = { difficulty: "全部", platform: "全部", topic: "全部", status: "全部", collection: "全部", query: "" };

    function apply() {
      var shown = 0;
      var q = (state.query || "").trim().toLowerCase();
      var favorites = getFavorites();
      var lists = getLists();
      items.forEach(function (item) {
        var permalink = item.getAttribute("data-permalink") || "";
        var topics = (item.getAttribute("data-topics") || "").split("|").filter(Boolean);
        var status = readRaw(KEYS.statusPrefix + permalink) || "";
        var collectionOk = true;
        if (state.collection === "收藏") {
          collectionOk = favorites.indexOf(permalink) !== -1;
        } else if (state.collection.indexOf("list:") === 0) {
          var listId = state.collection.slice(5);
          var list = lists.filter(function (l) { return l.id === listId; })[0];
          collectionOk = !!(list && list.items.indexOf(permalink) !== -1);
        }
        var queryOk = true;
        if (q) {
          var summaryNode = item.querySelector(".solution-summary");
          var haystack = [
            item.getAttribute("data-title") || "",
            item.getAttribute("data-platform") || "",
            item.getAttribute("data-problem-id") || "",
            topics.join(" "),
            summaryNode ? summaryNode.textContent : ""
          ].join(" ").toLowerCase();
          queryOk = haystack.indexOf(q) !== -1;
        }
        var ok = (state.difficulty === "全部" || item.getAttribute("data-difficulty") === state.difficulty)
          && (state.platform === "全部" || item.getAttribute("data-platform") === state.platform)
          && (state.topic === "全部" || topics.indexOf(state.topic) !== -1)
          && (state.status === "全部" || status === state.status)
          && collectionOk && queryOk;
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
      apply();
    }

    function syncCollectionFilters() {
      var lists = getLists();
      if (state.collection.indexOf("list:") === 0) {
        var currentId = state.collection.slice(5);
        if (!lists.some(function (l) { return l.id === currentId; })) state.collection = "全部";
      }
      var holder = root.querySelector("[data-custom-list-filters]");
      if (holder) {
        holder.innerHTML = "";
        lists.forEach(function (list) {
          var btn = el("button", "filter-chip", list.name + " (" + list.items.length + ")");
          btn.type = "button";
          btn.setAttribute("data-filter-value", "list:" + list.id);
          holder.appendChild(btn);
        });
      }
      var row = root.querySelector('[data-filter-group="collection"]');
      if (row) {
        Array.prototype.forEach.call(row.querySelectorAll(".filter-chip"), function (btn) {
          btn.classList.toggle("is-active", btn.getAttribute("data-filter-value") === state.collection);
        });
      }
      apply();
    }

    // 搜索框
    function rememberSearch(value) {
      var v = (value || "").trim();
      if (!v) return;
      var arr = readJSON(KEYS.recentSearches, []);
      if (!Array.isArray(arr)) arr = [];
      arr = arr.filter(function (x) { return typeof x === "string" && x !== v; });
      arr.unshift(v);
      writeJSON(KEYS.recentSearches, arr.slice(0, 5));
      renderRecentSearches();
    }

    function renderRecentSearches() {
      if (!recentWrap || !recentList) return;
      var arr = readJSON(KEYS.recentSearches, []);
      if (!Array.isArray(arr)) arr = [];
      arr = arr.filter(function (x) { return typeof x === "string" && x.trim(); }).slice(0, 5);
      recentList.innerHTML = "";
      if (!arr.length) { recentWrap.hidden = true; return; }
      arr.forEach(function (q) {
        var chip = el("button", "recent-search-chip", q);
        chip.type = "button";
        chip.setAttribute("data-recent-search", q);
        chip.title = "再次搜索：" + q;
        recentList.appendChild(chip);
      });
      recentWrap.hidden = false;
    }

    if (searchInput) {
      var searchTimer = null;
      searchInput.addEventListener("input", function () {
        state.query = searchInput.value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(apply, 120);
      });
      searchInput.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          state.query = searchInput.value;
          rememberSearch(searchInput.value);
          apply();
        }
      });
      searchInput.addEventListener("change", function () {
        state.query = searchInput.value;
        rememberSearch(searchInput.value);
        apply();
      });
    }
    if (recentList) {
      recentList.addEventListener("click", function (ev) {
        var chip = ev.target.closest ? ev.target.closest("button[data-recent-search]") : null;
        if (!chip) return;
        var q = chip.getAttribute("data-recent-search");
        if (searchInput) searchInput.value = q;
        state.query = q;
        rememberSearch(q);
        apply();
      });
    }
    renderRecentSearches();

    // 随机一题 / 每日一题
    function goToItem(item) {
      var link = item ? item.querySelector(".solution-title a") : null;
      if (link) window.location.assign(link.getAttribute("href"));
    }
    var randomBtn = root.querySelector("[data-solution-random]");
    if (randomBtn) {
      randomBtn.addEventListener("click", function () {
        var visible = items.filter(function (item) { return !item.hidden; });
        var pool = visible.length ? visible : items;
        if (!pool.length) return;
        goToItem(pool[Math.floor(Math.random() * pool.length)]);
      });
    }
    var dailyBtn = root.querySelector("[data-solution-daily]");
    if (dailyBtn) {
      dailyBtn.addEventListener("click", function () {
        if (!items.length) return;
        var now = new Date();
        var dateKey = now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
        var hash = 0;
        for (var i = 0; i < dateKey.length; i++) hash = (hash * 31 + dateKey.charCodeAt(i)) % 1000003;
        goToItem(items[hash % items.length]);
      });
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

    document.addEventListener("dsh:collections-changed", syncCollectionFilters);

    syncCollectionFilters();
  }

  /* ---------- 学习状态 ---------- */

  function initSolutionStatus() {
    function readStatus(key) { return readRaw(KEYS.statusPrefix + key) || ""; }
    function saveStatus(key, value) { writeRaw(KEYS.statusPrefix + key, value || null); }

    Array.prototype.forEach.call(document.querySelectorAll("[data-solution-card-status]"), function (badge) {
      var st = readStatus(badge.getAttribute("data-solution-permalink"));
      if (st) {
        badge.textContent = st;
        badge.className = "solution-card-status " + (STATUS_CLASSES[st] || "");
        badge.hidden = false;
      } else {
        badge.hidden = true;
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
      Array.prototype.forEach.call(currentBadges, function (badge) {
        badge.textContent = st || "未标记";
        badge.className = "status-badge" + (st ? " " + (STATUS_CLASSES[st] || "") : "");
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

  /* ---------- 收藏与自定义题单 ---------- */

  function updateFavoriteButtons(permalink, isFav) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-favorite-toggle]"), function (btn) {
      if (btn.getAttribute("data-solution-permalink") !== permalink) return;
      btn.classList.toggle("is-fav", isFav);
      btn.setAttribute("aria-pressed", isFav ? "true" : "false");
      var label = isFav ? "取消收藏" : "收藏这道题";
      if (btn.getAttribute("data-favorite-style") === "icon") {
        btn.textContent = isFav ? "★" : "☆";
        btn.setAttribute("aria-label", label + "：" + (btn.getAttribute("data-solution-title") || ""));
        btn.title = label;
      } else {
        btn.textContent = isFav ? "★ 已收藏" : "☆ 收藏";
        btn.title = label;
        btn.setAttribute("aria-label", label);
      }
    });
  }

  function initFavoriteButtons() {
    var favorites = getFavorites();
    Array.prototype.forEach.call(document.querySelectorAll("[data-favorite-toggle]"), function (btn) {
      var permalink = btn.getAttribute("data-solution-permalink") || "";
      updateFavoriteButtons(permalink, favorites.indexOf(permalink) !== -1);
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var arr = getFavorites();
        var idx = arr.indexOf(permalink);
        var isFav;
        if (idx === -1) { arr.push(permalink); isFav = true; } else { arr.splice(idx, 1); isFav = false; }
        writeJSON(KEYS.favorites, arr);
        updateFavoriteButtons(permalink, isFav);
        dispatchCollectionsChanged();
      });
    });
  }

  function initListPicker() {
    var picker = document.querySelector("[data-list-picker]");
    if (!picker) return;
    var permalink = picker.getAttribute("data-solution-permalink") || location.pathname;
    var itemsBox = picker.querySelector("[data-list-picker-items]");
    var form = picker.querySelector("[data-list-picker-create]");

    function render() {
      var lists = getLists();
      itemsBox.innerHTML = "";
      if (!lists.length) {
        itemsBox.appendChild(el("p", "list-picker-empty", "还没有题单，下面新建一个"));
        return;
      }
      lists.forEach(function (list) {
        var row = el("div", "list-picker-row");
        var label = document.createElement("label");
        label.className = "list-picker-item";
        var checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = list.items.indexOf(permalink) !== -1;
        checkbox.setAttribute("data-list-check", list.id);
        checkbox.addEventListener("change", function () {
          var all = getLists();
          var target = all.filter(function (l) { return l.id === list.id; })[0];
          if (!target) return;
          var idx = target.items.indexOf(permalink);
          if (checkbox.checked && idx === -1) target.items.push(permalink);
          if (!checkbox.checked && idx !== -1) target.items.splice(idx, 1);
          saveLists(all);
          dispatchCollectionsChanged();
          var countEl = row.querySelector(".list-picker-count");
          if (countEl) countEl.textContent = target.items.length + " 题";
        });
        label.appendChild(checkbox);
        label.appendChild(el("span", "list-picker-name", list.name));
        label.appendChild(el("em", "list-picker-count", list.items.length + " 题"));
        row.appendChild(label);
        var del = el("button", "list-delete", "×");
        del.type = "button";
        del.title = "删除题单：" + list.name;
        del.setAttribute("aria-label", "删除题单：" + list.name);
        del.addEventListener("click", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          if (!window.confirm("删除题单「" + list.name + "」？里面的题目不会被删除。")) return;
          var all = getLists().filter(function (l) { return l.id !== list.id; });
          saveLists(all);
          render();
          dispatchCollectionsChanged();
        });
        row.appendChild(del);
        itemsBox.appendChild(row);
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var input = form.querySelector("input");
        var name = (input.value || "").trim().slice(0, 24);
        if (!name) { input.focus(); return; }
        var lists = getLists();
        var existing = lists.filter(function (l) { return l.name === name; })[0];
        if (existing) {
          if (existing.items.indexOf(permalink) === -1) existing.items.push(permalink);
        } else {
          lists.push({ id: "list-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name, items: [permalink] });
        }
        saveLists(lists);
        input.value = "";
        render();
        dispatchCollectionsChanged();
      });
    }

    render();
  }

  /* ---------- 本地笔记 / 错题本 ---------- */

  function noteStorageKey(permalink) { return KEYS.notePrefix + permalink; }

  function noteMarkdown(meta, note, level) {
    var heading = level === 3 ? "###" : "##";
    var subheading = level === 3 ? "####" : "###";
    var lines = [];
    lines.push(heading + " " + meta.title);
    var source = [];
    if (meta.platform) source.push(meta.platform + (meta.problemId ? " #" + meta.problemId : ""));
    if (meta.difficulty) source.push("难度：" + meta.difficulty);
    if (source.length) lines.push("- 题目：" + source.join(" · "));
    if (meta.topics) lines.push("- 标签：" + meta.topics.split(/\s+/).filter(Boolean).map(function (t) { return "#" + t; }).join(" "));
    lines.push("- 状态：" + (meta.status || "未标记"));
    lines.push("- 收藏：" + (meta.favorite ? "是" : "否"));
    if (meta.lists && meta.lists.length) lines.push("- 题单：" + meta.lists.join("、"));
    if (meta.url) lines.push("- 链接：" + meta.url);
    if (note && note.updatedAt) lines.push("- 笔记更新：" + formatDateTime(note.updatedAt));
    lines.push("");
    lines.push(subheading + " 我的笔记");
    lines.push("");
    lines.push((note && note.text ? note.text.trim() : "（暂无笔记）"));
    return lines.join("\n");
  }

  function initNotes() {
    // 总览卡片上的「有笔记」标记
    Array.prototype.forEach.call(document.querySelectorAll("[data-solution-note-badge]"), function (badge) {
      var data = readJSON(noteStorageKey(badge.getAttribute("data-solution-permalink")), null);
      if (data && typeof data.text === "string" && data.text.trim()) {
        badge.hidden = false;
        badge.title = "笔记：" + data.text.trim().slice(0, 120);
      } else {
        badge.hidden = true;
      }
    });

    var section = document.querySelector("[data-solution-notes]");
    if (!section) return;
    var key = section.getAttribute("data-solution-key") || location.pathname;
    var storageKey = noteStorageKey(key);
    var input = section.querySelector("[data-notes-input]");
    var statusEl = section.querySelector("[data-notes-status]");
    var metaEl = section.querySelector("[data-notes-meta]");
    var copyBtn = section.querySelector("[data-notes-copy-md]");
    var clearBtn = section.querySelector("[data-notes-clear]");
    var saveTimer = null;

    function updateMeta(text, updatedAt) {
      var count = text ? text.length : 0;
      if (metaEl) metaEl.textContent = count + " 字 · 上次保存：" + (updatedAt ? formatDateTime(updatedAt) : "—");
    }

    function persist(showStatus) {
      var text = input.value;
      var now = new Date().toISOString();
      if (text.trim()) writeJSON(storageKey, { text: text, updatedAt: now });
      else writeRaw(storageKey, null);
      updateMeta(text, text.trim() ? now : "");
      if (statusEl) statusEl.textContent = text.trim() ? (showStatus || "已保存") : "空白，未保存";
    }

    var initial = readJSON(storageKey, null);
    if (initial && typeof initial.text === "string") {
      input.value = initial.text;
      updateMeta(initial.text, initial.updatedAt);
      if (statusEl) statusEl.textContent = "已从本地读取";
    } else {
      updateMeta("", "");
      if (statusEl) statusEl.textContent = "自动保存";
    }

    input.addEventListener("input", function () {
      if (statusEl) statusEl.textContent = "保存中…";
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { persist("已保存"); }, 450);
    });
    input.addEventListener("blur", function () {
      clearTimeout(saveTimer);
      persist("已保存");
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (!input.value.trim()) return;
        if (!window.confirm("清空本题的本地笔记？")) return;
        input.value = "";
        clearTimeout(saveTimer);
        persist("已清空");
        input.focus();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        // 先确保最新内容落盘
        clearTimeout(saveTimer);
        persist("已保存");
        var note = readJSON(storageKey, null) || { text: input.value, updatedAt: new Date().toISOString() };
        var lists = getLists().filter(function (l) { return l.items.indexOf(key) !== -1; }).map(function (l) { return l.name; });
        var md = noteMarkdown({
          title: section.getAttribute("data-solution-title") || document.title,
          platform: section.getAttribute("data-solution-platform"),
          problemId: section.getAttribute("data-solution-problem-id"),
          difficulty: section.getAttribute("data-solution-difficulty"),
          topics: section.getAttribute("data-solution-topics"),
          status: readRaw(KEYS.statusPrefix + key) || "未标记",
          favorite: getFavorites().indexOf(key) !== -1,
          lists: lists,
          url: section.getAttribute("data-solution-url") || location.href
        }, note);
        copyText(md, function (ok) {
          if (statusEl) statusEl.textContent = ok ? "已复制 Markdown" : "复制失败，请手动复制";
          flashButton(copyBtn, ok ? "已复制 ✓" : "复制失败");
        });
      });
    }
  }

  /* ---------- 最近浏览 ---------- */

  function initVisitTracking() {
    var section = document.querySelector("[data-solution-notes]");
    if (!section) return;
    var permalink = section.getAttribute("data-solution-key");
    var title = section.getAttribute("data-solution-title");
    if (!permalink || !title) return;
    var arr = readJSON(KEYS.recentViews, []);
    if (!Array.isArray(arr)) arr = [];
    arr = arr.filter(function (x) { return x && typeof x.permalink === "string" && x.permalink !== permalink; });
    arr.unshift({ permalink: permalink, title: title, visitedAt: new Date().toISOString() });
    writeJSON(KEYS.recentViews, arr.slice(0, 8));
  }

  function initRecentViews() {
    var card = document.querySelector("[data-recent-views-card]");
    var list = document.querySelector("[data-recent-views]");
    if (!card || !list) return;
    var arr = readJSON(KEYS.recentViews, []);
    if (!Array.isArray(arr)) arr = [];
    arr = arr.filter(function (x) { return x && typeof x.permalink === "string" && typeof x.title === "string"; }).slice(0, 5);
    list.innerHTML = "";
    if (!arr.length) { card.hidden = true; return; }
    arr.forEach(function (entry) {
      var a = el("a", "recent-view-item");
      a.href = entry.permalink;
      a.appendChild(el("span", "recent-view-title", entry.title));
      var d = new Date(entry.visitedAt);
      var timeText = isNaN(d.getTime()) ? "" : formatDateTime(entry.visitedAt).slice(5, 16);
      a.appendChild(el("span", "recent-view-time", timeText));
      list.appendChild(a);
    });
    card.hidden = false;
  }

  /* ---------- 代码标签栏 ---------- */

  function initCodeSwitch() {
    var content = document.querySelector(".post-content");
    if (!content) return;

    var LABELS = {
      cpp: "C++", c: "C", python: "Python", java: "Java", go: "Go",
      rust: "Rust", javascript: "JavaScript", typescript: "TypeScript",
      csharp: "C#", kotlin: "Kotlin", swift: "Swift", php: "PHP",
      ruby: "Ruby", scala: "Scala", sql: "SQL"
    };
    var PLAIN = { text: 1, plaintext: 1, txt: 1, markdown: 1, md: 1, plain: 1, console: 1, output: 1 };

    function normalizeLang(name) {
      name = (name || "").toLowerCase();
      if (name === "c++" || name === "cxx" || name === "cc") return "cpp";
      if (name === "python3" || name === "py") return "python";
      if (name === "golang") return "go";
      if (name === "js") return "javascript";
      if (name === "ts") return "typescript";
      if (name === "c#") return "csharp";
      return name;
    }

    var allowed = {};
    (content.getAttribute("data-code-languages") || "").split(",").forEach(function (name) {
      var lang = normalizeLang(name.trim());
      if (lang) allowed[lang] = true;
    });
    var hasAllowed = Object.keys(allowed).length > 0;

    function getBlockLang(block) {
      if (!block || !block.classList || !block.classList.contains("highlight")) return "";
      var code = block.querySelector("code[data-lang]");
      if (!code) return "";
      var lang = normalizeLang(code.getAttribute("data-lang") || "");
      if (!lang || PLAIN[lang]) return "";
      if (hasAllowed && !allowed[lang]) return "";
      return lang;
    }

    // 把相邻的不同语言代码块合并成一个带标签页的代码框
    var groups = [];
    var kids = Array.prototype.slice.call(content.children);
    var i = 0;
    while (i < kids.length) {
      var firstLang = getBlockLang(kids[i]);
      if (!firstLang) { i++; continue; }
      var run = [kids[i]];
      var seen = {};
      seen[firstLang] = true;
      var j = i + 1;
      while (j < kids.length) {
        var nextLang = getBlockLang(kids[j]);
        if (!nextLang || seen[nextLang]) break;
        seen[nextLang] = true;
        run.push(kids[j]);
        j++;
      }

      if (run.length > 1) {
        var group = el("div", "code-tab-group");
        var nav = el("div", "code-tabs-nav");
        nav.setAttribute("role", "tablist");
        nav.setAttribute("aria-label", "代码语言");
        var panels = el("div", "code-tab-panels");
        run[0].parentNode.insertBefore(group, run[0]);
        group.appendChild(nav);
        group.appendChild(panels);

        run.forEach(function (block) {
          var lang = getBlockLang(block);
          panels.appendChild(block);
          block.setAttribute("role", "tabpanel");
          var btn = el("button", "code-tab", LABELS[lang] || lang.toUpperCase());
          btn.type = "button";
          btn.setAttribute("role", "tab");
          btn.setAttribute("data-code-lang", lang);
          btn.addEventListener("click", function () {
            applyPreference(lang, true);
          });
          nav.appendChild(btn);
        });
        groups.push({ nav: nav, panels: panels });
      }
      i = j;
    }

    if (!groups.length) return;

    function applyPreference(lang, persist) {
      groups.forEach(function (entry) {
        var tabs = Array.prototype.slice.call(entry.nav.querySelectorAll(".code-tab"));
        var target = tabs.filter(function (tab) { return tab.getAttribute("data-code-lang") === lang; })[0] || tabs[0];
        var activeLang = target.getAttribute("data-code-lang");
        tabs.forEach(function (tab) {
          var on = tab === target;
          tab.classList.toggle("is-active", on);
          tab.setAttribute("aria-selected", on ? "true" : "false");
          tab.tabIndex = on ? 0 : -1;
        });
        Array.prototype.forEach.call(entry.panels.children, function (block) {
          block.hidden = getBlockLang(block) !== activeLang;
        });
      });
      if (persist) writeRaw(KEYS.codeLang, lang);
    }

    var saved = readRaw(KEYS.codeLang) || "";
    applyPreference(saved, false);
  }

  /* ---------- 代码显示偏好（字号 / 自动换行） ---------- */

  function initReadingPrefs() {
    var content = document.querySelector(".post-content");
    var prefs = document.querySelector("[data-reading-prefs]");
    if (!content || !prefs) return;
    var DEFAULT_SIZE = 13;
    var size = parseInt(readRaw(KEYS.codeFont), 10);
    if (!(size >= 11 && size <= 18)) size = DEFAULT_SIZE;
    var wrap = readRaw(KEYS.codeWrap) === "1";
    var decBtn = prefs.querySelector("[data-code-font-dec]");
    var incBtn = prefs.querySelector("[data-code-font-inc]");
    var wrapBtn = prefs.querySelector("[data-code-wrap-toggle]");

    function apply() {
      content.style.setProperty("--solution-code-size", size + "px");
      content.classList.toggle("code-wrap", wrap);
      if (wrapBtn) {
        wrapBtn.classList.toggle("is-active", wrap);
        wrapBtn.setAttribute("aria-pressed", wrap ? "true" : "false");
        wrapBtn.textContent = wrap ? "自动换行：开" : "自动换行";
      }
    }
    if (decBtn) decBtn.addEventListener("click", function () {
      size = Math.max(11, size - 1);
      writeRaw(KEYS.codeFont, String(size));
      apply();
    });
    if (incBtn) incBtn.addEventListener("click", function () {
      size = Math.min(18, size + 1);
      writeRaw(KEYS.codeFont, String(size));
      apply();
    });
    if (wrapBtn) wrapBtn.addEventListener("click", function () {
      wrap = !wrap;
      writeRaw(KEYS.codeWrap, wrap ? "1" : "0");
      apply();
    });
    apply();
  }

  /* ---------- 本地数据导出 / 导入 / 复制全部笔记 ---------- */

  function collectLocalData() {
    var data = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (!key) continue;
        if (MANAGED_PREFIXES.some(function (p) { return key.indexOf(p) === 0; })) {
          data[key] = localStorage.getItem(key);
        }
      }
    } catch (e) { /* 忽略 */ }
    return data;
  }

  function buildLearningSummary(root) {
    var cards = Array.prototype.slice.call(root.querySelectorAll(".solution-item"));
    var favorites = getFavorites();
    var lists = getLists();
    var statusLines = [];
    var favoriteLines = [];
    var noteSections = [];

    cards.forEach(function (card) {
      var permalink = card.getAttribute("data-permalink") || "";
      var title = card.getAttribute("data-title") || permalink;
      var platform = card.getAttribute("data-platform") || "";
      var problemId = card.getAttribute("data-problem-id") || "";
      var label = "**" + title + "**" + (platform ? "（" + platform + (problemId ? " #" + problemId : "") + "）" : "");
      var status = readRaw(KEYS.statusPrefix + permalink) || "";
      if (status) statusLines.push("- " + label + "：" + status);
      if (favorites.indexOf(permalink) !== -1) favoriteLines.push("- " + label + " — " + location.origin + permalink);
      var note = readJSON(noteStorageKey(permalink), null);
      if (note && typeof note.text === "string" && note.text.trim()) {
        noteSections.push(noteMarkdown({
          title: title,
          platform: platform,
          problemId: problemId,
          difficulty: card.getAttribute("data-difficulty") || "",
          topics: (card.getAttribute("data-topics") || "").split("|").filter(Boolean).join(" "),
          status: status || "未标记",
          favorite: favorites.indexOf(permalink) !== -1,
          lists: lists.filter(function (l) { return l.items.indexOf(permalink) !== -1; }).map(function (l) { return l.name; }),
          url: location.origin + permalink
        }, note, 3));
      }
    });

    var listSections = lists.map(function (list) {
      var out = ["### " + list.name + "（" + list.items.length + " 题）"];
      if (!list.items.length) out.push("- （空）");
      list.items.forEach(function (permalink) {
        var card = cards.filter(function (c) { return c.getAttribute("data-permalink") === permalink; })[0];
        out.push("- " + (card ? "**" + (card.getAttribute("data-title") || permalink) + "**" : "`" + permalink + "`"));
      });
      return out.join("\n");
    });

    var recent = readJSON(KEYS.recentViews, []);
    if (!Array.isArray(recent)) recent = [];
    var recentLines = recent.filter(function (x) { return x && typeof x.title === "string" && typeof x.permalink === "string"; }).map(function (x) {
      return "- " + formatDateTime(x.visitedAt) + " · [" + x.title + "](" + location.origin + x.permalink + ")";
    });

    var LANG_NAMES = { cpp: "C++", c: "C", python: "Python", java: "Java", go: "Go", rust: "Rust", javascript: "JavaScript", typescript: "TypeScript", csharp: "C#", kotlin: "Kotlin", swift: "Swift", php: "PHP", ruby: "Ruby", scala: "Scala", sql: "SQL" };
    var prefLines = [];
    var langPref = readRaw(KEYS.codeLang) || "";
    if (langPref) prefLines.push("- 代码语言偏好：" + (LANG_NAMES[langPref] || langPref));
    var fontPref = readRaw(KEYS.codeFont) || "";
    if (fontPref) prefLines.push("- 代码字号：" + fontPref + "px");
    var wrapPref = readRaw(KEYS.codeWrap);
    if (wrapPref === "1" || wrapPref === "0") prefLines.push("- 自动换行：" + (wrapPref === "1" ? "开" : "关"));

    var planLines = [];
    var plans = readJSON("dsh-about-plans", null);
    if (!Array.isArray(plans)) {
      var oldPlan = readJSON("dsh-about-plan", null);
      if (oldPlan && typeof oldPlan.text === "string") plans = [{ name: oldPlan.title || "未命名规划", content: oldPlan.text, updatedAt: oldPlan.updatedAt || "" }];
      else plans = [];
    }
    plans.forEach(function (p) {
      if (!p || ((!p.name || !p.name.trim()) && (!p.content || !p.content.trim()))) return;
      var block = ["### " + ((p.name || "").trim() || "未命名规划")];
      if (p.updatedAt) block.push("- 更新时间：" + formatDateTime(p.updatedAt));
      block.push("");
      block.push((p.content || "").trim() || "（暂无正文）");
      planLines.push(block.join("\n"));
    });

    var hasAnything = statusLines.length || favoriteLines.length || noteSections.length || lists.length || recentLines.length || prefLines.length || planLines.length;
    if (!hasAnything) return "";

    var parts = [];
    parts.push("# 本地学习数据汇总");
    parts.push("");
    parts.push("> 导出时间：" + formatDateTime(new Date().toISOString()));
    parts.push("> 说明：这些内容只保存在当前浏览器；学习状态、收藏、题单和偏好不是题解正文，恢复请使用 JSON 备份。");
    parts.push("");
    if (statusLines.length) { parts.push("## 学习状态"); parts.push(""); parts.push(statusLines.join("\n")); parts.push(""); }
    if (favoriteLines.length) { parts.push("## 收藏的题目"); parts.push(""); parts.push(favoriteLines.join("\n")); parts.push(""); }
    if (listSections.length) { parts.push("## 自定义题单"); parts.push(""); parts.push(listSections.join("\n\n")); parts.push(""); }
    if (noteSections.length) { parts.push("## 我的笔记"); parts.push(""); parts.push(noteSections.join("\n\n---\n\n")); parts.push(""); }
    if (recentLines.length) { parts.push("## 最近浏览"); parts.push(""); parts.push(recentLines.join("\n")); parts.push(""); }
    if (prefLines.length) { parts.push("## 代码与显示偏好"); parts.push(""); parts.push(prefLines.join("\n")); parts.push(""); }
    if (planLines.length) { parts.push("## 关于页的本地规划"); parts.push(""); parts.push(planLines.join("\n\n---\n\n")); parts.push(""); }
    return parts.join("\n").replace(/\n+$/, "") + "\n";
  }

  function initDataTools() {
    var root = document.querySelector(".solutions-dashboard");
    if (!root) return;
    var statusEl = root.querySelector("[data-local-data-status]");
    var exportBtn = root.querySelector("[data-data-export]");
    var downloadMdBtn = root.querySelector("[data-data-download-md]");
    var importInput = root.querySelector("[data-data-import]");
    var copyAllBtn = root.querySelector("[data-data-copy-notes]");

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        var payload = { version: 1, exportedAt: new Date().toISOString(), data: collectLocalData() };
        var now = new Date();
        var filename = "blog-learning-data-" + now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate()) + ".json";
        downloadText(filename, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
        flashButton(exportBtn, "已导出 ✓");
        setStatus("备份已下载：" + filename);
      });
    }

    if (downloadMdBtn) {
      downloadMdBtn.addEventListener("click", function () {
        var md = buildLearningSummary(root);
        if (!md.trim()) {
          setStatus("还没有本地学习数据可下载");
          flashButton(downloadMdBtn, "暂无数据");
          return;
        }
        var now = new Date();
        var filename = "blog-learning-summary-" + now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate()) + ".md";
        downloadText(filename, md, "text/markdown;charset=utf-8");
        flashButton(downloadMdBtn, "已下载 ✓");
        setStatus("学习汇总已下载：" + filename);
      });
    }

    if (importInput) {
      importInput.addEventListener("change", function () {
        var file = importInput.files && importInput.files[0];
        if (!file) return;
        file.text().then(function (text) {
          var parsed;
          try { parsed = JSON.parse(text); } catch (e) { throw new Error("invalid json"); }
          if (!parsed || typeof parsed !== "object" || !parsed.data || typeof parsed.data !== "object" || Array.isArray(parsed.data)) {
            throw new Error("invalid data");
          }
          if (!window.confirm("导入备份会覆盖当前浏览器里的学习状态、笔记、收藏、题单、偏好和关于页规划，继续吗？")) return;
          var managedKeys = [];
          try {
            for (var i = 0; i < localStorage.length; i++) {
              var k = localStorage.key(i);
              if (k && MANAGED_PREFIXES.some(function (p) { return k.indexOf(p) === 0; })) managedKeys.push(k);
            }
          } catch (e) { /* 忽略 */ }
          managedKeys.forEach(function (k) { writeRaw(k, null); });
          Object.keys(parsed.data).forEach(function (k) {
            if (MANAGED_PREFIXES.some(function (p) { return k.indexOf(p) === 0; }) && typeof parsed.data[k] === "string") {
              writeRaw(k, parsed.data[k]);
            }
          });
          setStatus("已导入，正在刷新…");
          window.location.reload();
        }).catch(function () {
          setStatus("导入失败：请选择本页面导出的 JSON 备份文件");
          try { window.alert("导入失败：备份文件格式不正确"); } catch (e) { /* 忽略 */ }
        }).then(function () {
          try { importInput.value = ""; } catch (e) { /* 忽略 */ }
        });
      });
    }

    if (copyAllBtn) {
      copyAllBtn.addEventListener("click", function () {
        var favorites = getFavorites();
        var lists = getLists();
        var cards = Array.prototype.slice.call(root.querySelectorAll(".solution-item"));
        var sections = [];
        cards.forEach(function (card) {
          var permalink = card.getAttribute("data-permalink") || "";
          var note = readJSON(noteStorageKey(permalink), null);
          if (!note || typeof note.text !== "string" || !note.text.trim()) return;
          sections.push(noteMarkdown({
            title: card.getAttribute("data-title") || "",
            platform: card.getAttribute("data-platform") || "",
            problemId: card.getAttribute("data-problem-id") || "",
            difficulty: card.getAttribute("data-difficulty") || "",
            topics: (card.getAttribute("data-topics") || "").split("|").filter(Boolean).join(" "),
            status: readRaw(KEYS.statusPrefix + permalink) || "未标记",
            favorite: favorites.indexOf(permalink) !== -1,
            lists: lists.filter(function (l) { return l.items.indexOf(permalink) !== -1; }).map(function (l) { return l.name; }),
            url: location.origin + permalink
          }, note));
        });
        if (!sections.length) {
          setStatus("还没有任何本地笔记可复制");
          flashButton(copyAllBtn, "暂无笔记");
          return;
        }
        var md = "# 题解笔记汇总\n\n> 导出时间：" + formatDateTime(new Date().toISOString()) + "\n\n" + sections.join("\n\n---\n\n") + "\n";
        copyText(md, function (ok) {
          setStatus(ok ? "已复制全部笔记 Markdown" : "复制失败，请检查浏览器剪贴板权限");
          flashButton(copyAllBtn, ok ? "已复制 ✓" : "复制失败");
        });
      });
    }
  }

  /* ---------- 初始化 ---------- */

  function init() {
    initRadar();
    initFilters();
    initSolutionStatus();
    initFavoriteButtons();
    initListPicker();
    initNotes();
    initVisitTracking();
    initRecentViews();
    initCodeSwitch();
    initReadingPrefs();
    initDataTools();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
