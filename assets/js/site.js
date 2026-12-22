(function () {
  "use strict";

  /* ---------- 右侧栏：今天的日期 + 本月日历（按访客本地时间） ---------- */
  function initCalendar() {
    var box = document.getElementById("today-box");
    if (!box) return;

    var now = new Date();
    var y = now.getFullYear();
    var m = now.getMonth();
    var d = now.getDate();
    var weekdays = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };

    box.setAttribute("datetime", y + "-" + pad(m + 1) + "-" + pad(d));
    var dateEl = document.getElementById("today-date");
    var weekEl = document.getElementById("today-week");
    var numEl = document.getElementById("today-num");
    if (dateEl) dateEl.textContent = y + "年" + (m + 1) + "月" + d + "日";
    if (weekEl) weekEl.textContent = weekdays[now.getDay()];
    if (numEl) numEl.textContent = String(d);

    var monthEl = document.getElementById("calendar-month");
    if (monthEl) monthEl.textContent = y + "年" + (m + 1) + "月";

    var grid = document.getElementById("calendar-days");
    if (!grid) return;
    grid.textContent = "";

    var firstWeekday = (new Date(y, m, 1).getDay() + 6) % 7; // 周一 = 0
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < firstWeekday; i++) {
      var blank = document.createElement("span");
      blank.className = "cal-day is-empty";
      blank.setAttribute("aria-hidden", "true");
      frag.appendChild(blank);
    }
    for (var day = 1; day <= daysInMonth; day++) {
      var cell = document.createElement("span");
      cell.className = "cal-day" + (day === d ? " is-today" : "");
      cell.textContent = String(day);
      if (day === d) {
        cell.setAttribute("aria-current", "date");
        cell.setAttribute("title", "今天");
      }
      frag.appendChild(cell);
    }
    grid.appendChild(frag);
  }

  /* ---------- 左侧栏：目录跟随阅读位置高亮 ---------- */
  function initTocSpy() {
    var sidebar = document.querySelector(".sidebar-left");
    var toc = sidebar && sidebar.querySelector(".sidebar-toc");
    var content = document.querySelector(".post-content");
    if (!sidebar || !toc || !content) return;

    var linkById = {};
    var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    links.forEach(function (link) {
      var raw = link.getAttribute("href").slice(1);
      var id = raw;
      try { id = decodeURIComponent(raw); } catch (e) { /* keep raw */ }
      linkById[id] = link;
    });

    var headings = Array.prototype.slice
      .call(content.querySelectorAll("h2[id], h3[id], h4[id]"))
      .filter(function (h) { return !!linkById[h.id]; });
    if (!headings.length) return;

    var activeLink = null;
    var ticking = false;
    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function keepVisible(link) {
    if (getComputedStyle(sidebar).display === "none") return;
    var scroller = sidebar.querySelector(".sidebar-toc");
    if (!scroller) return;
    if ((scroller.scrollHeight || 0) <= scroller.clientHeight + 1) return;
    var box = scroller.getBoundingClientRect();
    var item = link.getBoundingClientRect();
    var margin = 28;
    if (item.top >= box.top + margin && item.bottom <= box.bottom - margin) return;

    var top = scroller.scrollTop + (item.top - box.top) - scroller.clientHeight / 2 + item.height / 2;
    if (typeof scroller.scrollTo === "function") {
      scroller.scrollTo({ top: Math.max(0, top), behavior: reducedMotion ? "auto" : "smooth" });
    } else {
      scroller.scrollTop = Math.max(0, top);
    }
  }

    function setActive(id) {
      var link = linkById[id];
      if (!link || link === activeLink) return;

      if (activeLink) {
        activeLink.classList.remove("is-active");
        activeLink.removeAttribute("aria-current");
      }
      Array.prototype.forEach.call(toc.querySelectorAll(".is-ancestor"), function (el) {
        el.classList.remove("is-ancestor");
      });

      link.classList.add("is-active");
      link.setAttribute("aria-current", "location");

      // 当前条目所在的各级父目录也亮起来
      var li = link.closest("li");
      while (li) {
        var parent = li.parentElement ? li.parentElement.closest("li") : null;
        if (!parent) break;
        var parentLink = parent.querySelector(":scope > a");
        if (parentLink) parentLink.classList.add("is-ancestor");
        li = parent;
      }

      activeLink = link;
      keepVisible(link);
    }

    function update() {
      ticking = false;

      // 阅读线在视口顶部下方约 130px：标题越过这条线就算进入了这一节
      var offset = 130;
      var index = 0;
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= offset) index = i;
        else break;
      }

      var doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
        index = headings.length - 1;
      }

      setActive(headings[index].id);
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("hashchange", requestUpdate);

    update();
  }

  /* ---------- 很长的行内公式：窄屏下允许公式自己横向滚动 ---------- */
  function initMathOverflow() {
    var content = document.querySelector(".post-content");
    if (!content) return;
    var formulas = Array.prototype.slice
      .call(content.querySelectorAll(".katex"))
      .filter(function (k) { return !k.closest("table"); });
    if (!formulas.length) return;

    var timer = null;
    function refresh() {
      timer = null;
      var max = content.clientWidth;
      formulas.forEach(function (k) {
        var had = k.classList.contains("is-wide");
        var wide = had ? (k.scrollWidth > max + 0.5) : (k.getBoundingClientRect().width > max + 0.5);
        if (wide !== had) k.classList.toggle("is-wide", wide);
      });
    }
    function onResize() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(refresh, 150);
    }
    window.addEventListener("resize", onResize);
    refresh();
  }

  /* ---------- 阅读进度：按文章正文滚动位置算百分比 ---------- */
  function initReadingProgress() {
    var content = document.querySelector(".post-content");
    if (!content) return;
    var values = document.querySelectorAll("[data-read-progress-value]");
    var fills = document.querySelectorAll("[data-read-progress-fill]");
    var bars = document.querySelectorAll("[data-read-progress-bar]");
    var ring = document.querySelector("[data-read-progress-ring]");
    var ringCircumference = ring ? 2 * Math.PI * ring.r.baseVal.value : 0;
    var progressCard = document.querySelector(".read-progress-card");
    var totalMinutes = progressCard ? (parseInt(progressCard.getAttribute("data-read-total"), 10) || 0) : 0;
    var statusEl = document.querySelector("[data-read-progress-status]");
    if (!values.length) return;

    var ticking = false;
    function update() {
      ticking = false;
      var rect = content.getBoundingClientRect();
      var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      var top = rect.top + window.scrollY;
      var height = rect.height;
      var start = top;
      var end = top + height - viewportHeight;
      var ratio;
      if (end <= start) {
        ratio = (rect.top <= 0 || window.scrollY > start) ? 1 : 0;
      } else {
        ratio = (window.scrollY - start) / (end - start);
      }
      ratio = Math.max(0, Math.min(1, ratio));
      var percent = Math.round(ratio * 100);
      var width = (ratio * 100).toFixed(2) + "%";

      Array.prototype.forEach.call(values, function (el) {
        el.textContent = percent + "%";
      });
      Array.prototype.forEach.call(fills, function (el) {
        el.style.width = width;
      });
      Array.prototype.forEach.call(bars, function (el) {
        el.setAttribute("aria-valuenow", String(percent));
      });
      if (ring && ringCircumference) {
        ring.style.strokeDashoffset = (ringCircumference * (1 - ratio)).toFixed(2);
      }
      if (statusEl) {
        if (percent >= 100) {
          statusEl.textContent = "已读完";
        } else if (ratio <= 0) {
          statusEl.textContent = totalMinutes > 0 ? "全文约 " + totalMinutes + " 分钟" : "开始阅读";
        } else {
          var remain = Math.max(1, Math.ceil(totalMinutes * (1 - ratio)));
          statusEl.textContent = totalMinutes > 0 ? "还剩约 " + remain + " 分钟" : "继续阅读";
        }
      }
    }
    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("load", requestUpdate);
    if (window.ResizeObserver) {
      try { new ResizeObserver(requestUpdate).observe(content); } catch (e) { /* older browsers */ }
    }
    update();
  }

  function init() {
    initCalendar();
    initTocSpy();
    initMathOverflow();
    initReadingProgress();
    initAboutPlan();
  }

  function initAboutPlan() {
    var section = document.querySelector("[data-about-plans]");
    if (!section) return;
    var NEW_KEY = "dsh-about-plans";
    var OLD_KEY = "dsh-about-plan";
    var listEl = section.querySelector("[data-plans-list]");
    var addBtn = section.querySelector("[data-plans-add]");
    var downloadAllBtn = section.querySelector("[data-plans-download-all]");
    var saveFolderBtn = section.querySelector("[data-plans-save-folder]");
    var globalStatusEl = section.querySelector("[data-plans-status]");
    var plans = [];
    var globalFlashTimer = null;

    function pad2(n) { return n < 10 ? "0" + n : "" + n; }
    function formatTime(iso) {
      if (!iso) return "—";
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "—";
      return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    }
    function mk(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined && text !== null) node.textContent = text;
      return node;
    }
    function genId() { return "plan-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    function blankPlan() { return { id: genId(), name: "", content: "", updatedAt: "" }; }
    function setGlobalStatus(text) {
      if (!globalStatusEl) return;
      globalStatusEl.textContent = text || "";
      clearTimeout(globalFlashTimer);
      if (text) globalFlashTimer = setTimeout(function () { if (globalStatusEl.textContent === text) globalStatusEl.textContent = ""; }, 5000);
    }

    function loadPlans() {
      var raw = null;
      try { raw = localStorage.getItem(NEW_KEY); } catch (e) { raw = null; }
      if (raw) {
        try {
          var arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            return arr.filter(function (p) { return p && typeof p.id === "string"; }).map(function (p) {
              return { id: p.id, name: typeof p.name === "string" ? p.name : "", content: typeof p.content === "string" ? p.content : "", updatedAt: typeof p.updatedAt === "string" ? p.updatedAt : "" };
            });
          }
        } catch (e) { /* 下面尝试旧版数据 */ }
      }
      try {
        var oldRaw = localStorage.getItem(OLD_KEY);
        if (oldRaw) {
          var old = JSON.parse(oldRaw);
          if (old && typeof old.text === "string" && (((old.title || "").trim()) || old.text.trim())) {
            var migrated = [{ id: genId(), name: typeof old.title === "string" ? old.title : "", content: old.text, updatedAt: old.updatedAt || "" }];
            localStorage.setItem(NEW_KEY, JSON.stringify(migrated));
            localStorage.removeItem(OLD_KEY);
            return migrated;
          }
        }
      } catch (e) { /* 忽略旧数据解析错误 */ }
      return [];
    }

    function savePlans() {
      var toSave = plans.filter(function (p) { return (p.name || "").trim() || (p.content || "").trim(); });
      try {
        if (toSave.length) localStorage.setItem(NEW_KEY, JSON.stringify(toSave));
        else localStorage.removeItem(NEW_KEY);
      } catch (e) { /* 浏览器禁用本地存储时跳过 */ }
    }

    function buildPlanMarkdown(plan) {
      var title = (plan.name || "").trim();
      var body = (plan.content || "").replace(/\s+$/, "");
      if (!title) return body + (body ? "\n" : "");
      if (/^#\s+/.test(body)) return body + "\n";
      return "# " + title + (body ? "\n\n" + body : "") + "\n";
    }
    function sanitizeFilename(name) {
      return String(name || "").trim().replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").slice(0, 40).trim() || "未命名规划";
    }
    function planFileEntries() {
      var used = {};
      var entries = [];
      plans.forEach(function (p) {
        var md = buildPlanMarkdown(p);
        if (!md.trim()) return;
        var base = sanitizeFilename(p.name || "未命名规划");
        var filename = base + ".md";
        var n = 2;
        while (used[filename.toLowerCase()]) { filename = base + "-" + n + ".md"; n++; }
        used[filename.toLowerCase()] = true;
        entries.push({ plan: p, filename: filename, markdown: md });
      });
      return entries;
    }
    function triggerDownload(filename, text) {
      var blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    }

    // ---- 轻量 Markdown 渲染（先转义 HTML，只生成安全标签） ----
    function escapeHtml(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function renderInline(raw) {
      var tokens = [];
      var s = escapeHtml(raw);
      s = s.replace(/`([^`]+)`/g, function (_, code) {
        tokens.push("<code>" + code + "</code>");
        return "\u0000T" + (tokens.length - 1) + "\u0000";
      });
      s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (match, label, url) {
        if (!/^(https?:\/\/|mailto:|\/|#)/i.test(url)) return label;
        return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
      });
      s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
      s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
      s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
      s = s.replace(/\u0000T(\d+)\u0000/g, function (_, idx) { return tokens[Number(idx)] || ""; });
      return s;
    }
    function isTableSeparator(line) {
      return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
    }
    function splitTableRow(line) {
      return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) { return c.trim(); });
    }
    function isBlockStart(lines, idx) {
      var l = lines[idx];
      if (/^\s*```/.test(l) || /^\s*#{1,6}\s+/.test(l) || /^\s*>\s?/.test(l)) return true;
      if (/^\s*[-*+]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l)) return true;
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) return true;
      if (l.indexOf("|") !== -1 && idx + 1 < lines.length && isTableSeparator(lines[idx + 1])) return true;
      return false;
    }
    function renderMarkdown(md) {
      var lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
      var out = [];
      var i = 0;
      while (i < lines.length) {
        var line = lines[i];
        if (!line.trim()) { i++; continue; }
        if (/^\s*```/.test(line)) {
          i++;
          var codeLines = [];
          while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) { codeLines.push(lines[i]); i++; }
          if (i < lines.length) i++;
          out.push('<pre class="about-plan-code"><code>' + escapeHtml(codeLines.join("\n")) + "</code></pre>");
          continue;
        }
        var hm = line.match(/^\s*(#{1,6})\s+(.+?)\s*#*\s*$/);
        if (hm) {
          var level = hm[1].length;
          out.push("<h" + level + ">" + renderInline(hm[2]) + "</h" + level + ">");
          i++;
          continue;
        }
        if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push("<hr>"); i++; continue; }
        if (line.indexOf("|") !== -1 && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
          var headers = splitTableRow(line);
          i += 2;
          var rows = [];
          while (i < lines.length && lines[i].trim() && lines[i].indexOf("|") !== -1) { rows.push(splitTableRow(lines[i])); i++; }
          var tableHtml = '<div class="about-plan-table-wrap"><table><thead><tr>' +
            headers.map(function (h) { return "<th>" + renderInline(h) + "</th>"; }).join("") + "</tr></thead><tbody>";
          rows.forEach(function (row) {
            tableHtml += "<tr>" + headers.map(function (_, idx) { return "<td>" + renderInline(row[idx] || "") + "</td>"; }).join("") + "</tr>";
          });
          tableHtml += "</tbody></table></div>";
          out.push(tableHtml);
          continue;
        }
        if (/^\s*>\s?/.test(line)) {
          var qLines = [];
          while (i < lines.length && /^\s*>\s?/.test(lines[i])) { qLines.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
          out.push("<blockquote>" + renderMarkdown(qLines.join("\n")) + "</blockquote>");
          continue;
        }
        if (/^\s*[-*+]\s+/.test(line)) {
          var items = [];
          var hasTask = false;
          while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
            var raw = lines[i].replace(/^\s*[-*+]\s+/, "");
            var tm = raw.match(/^\[([ xX])\]\s+(.*)$/);
            if (tm) {
              hasTask = true;
              var checked = tm[1].toLowerCase() === "x";
              items.push('<li class="plan-task"><span class="plan-check' + (checked ? " is-checked" : "") + '" aria-hidden="true">' + (checked ? "✓" : "") + "</span><span>" + renderInline(tm[2]) + "</span></li>");
            } else {
              items.push("<li>" + renderInline(raw) + "</li>");
            }
            i++;
          }
          out.push("<ul" + (hasTask ? ' class="plan-task-list"' : "") + ">" + items.join("") + "</ul>");
          continue;
        }
        if (/^\s*\d+[.)]\s+/.test(line)) {
          var oitems = [];
          while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { oitems.push("<li>" + renderInline(lines[i].replace(/^\s*\d+[.)]\s+/, "")) + "</li>"); i++; }
          out.push("<ol>" + oitems.join("") + "</ol>");
          continue;
        }
        var para = [];
        while (i < lines.length && lines[i].trim()) {
          if (para.length && isBlockStart(lines, i)) break;
          para.push(renderInline(lines[i].trim()));
          i++;
        }
        out.push("<p>" + para.join("<br>") + "</p>");
      }
      return out.join("");
    }
    function copyTextFallback(text, callback) {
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

    function createCard(plan) {
      var card = mk("section", "glass-panel about-plan-card");
      card.setAttribute("data-plan-id", plan.id);
      var head = mk("div", "about-plan-head");
      var titleWrap = mk("div", "about-plan-title-wrap");
      var nameInput = mk("input", "about-plan-name");
      nameInput.type = "text";
      nameInput.maxLength = 60;
      nameInput.placeholder = "给这份规划起个名字";
      nameInput.setAttribute("aria-label", "规划名称");
      nameInput.setAttribute("data-plan-name", "");
      nameInput.autocomplete = "off";
      nameInput.value = plan.name || "";
      titleWrap.appendChild(nameInput);
      titleWrap.appendChild(mk("p", "about-plan-sub", "支持 Markdown，自动保存在当前浏览器，不同设备不同步"));
      var statusEl = mk("span", "about-plan-status", plan.updatedAt ? "已从本地读取" : "自动保存");
      statusEl.setAttribute("data-plan-status", "");
      statusEl.setAttribute("role", "status");
      statusEl.setAttribute("aria-live", "polite");
      head.appendChild(titleWrap);
      head.appendChild(statusEl);

      var toolbar = mk("div", "about-plan-toolbar");
      var modes = mk("div", "about-plan-modes");
      modes.setAttribute("role", "tablist");
      modes.setAttribute("aria-label", "规划视图");
      var editBtn = mk("button", "about-plan-mode is-active", "编辑");
      editBtn.type = "button";
      editBtn.setAttribute("data-plan-mode", "edit");
      editBtn.setAttribute("role", "tab");
      editBtn.setAttribute("aria-selected", "true");
      var previewBtn = mk("button", "about-plan-mode", "预览");
      previewBtn.type = "button";
      previewBtn.setAttribute("data-plan-mode", "preview");
      previewBtn.setAttribute("role", "tab");
      previewBtn.setAttribute("aria-selected", "false");
      modes.appendChild(editBtn);
      modes.appendChild(previewBtn);
      var actions = mk("div", "about-plan-actions");
      var copyBtn = mk("button", "about-plan-btn", "复制 Markdown");
      copyBtn.type = "button";
      copyBtn.setAttribute("data-plan-copy", "");
      var downloadBtn = mk("button", "about-plan-btn", "下载 .md");
      downloadBtn.type = "button";
      downloadBtn.setAttribute("data-plan-download", "");
      var deleteBtn = mk("button", "about-plan-btn ghost", "删除");
      deleteBtn.type = "button";
      deleteBtn.setAttribute("data-plan-delete", "");
      actions.appendChild(copyBtn);
      actions.appendChild(downloadBtn);
      actions.appendChild(deleteBtn);
      toolbar.appendChild(modes);
      toolbar.appendChild(actions);

      var editorWrap = mk("div", "about-plan-editor");
      editorWrap.setAttribute("data-plan-editor", "");
      var textarea = mk("textarea", "about-plan-input");
      textarea.rows = 10;
      textarea.placeholder = "- [ ] 今天的计划\n- [ ] 本周要完成的目标\n……用 Markdown 直接写正文，标题写在上面";
      textarea.setAttribute("aria-label", "规划内容（Markdown）");
      textarea.setAttribute("data-plan-input", "");
      textarea.value = plan.content || "";
      editorWrap.appendChild(textarea);
      var previewEl = mk("div", "about-plan-preview");
      previewEl.setAttribute("data-plan-preview", "");
      previewEl.hidden = true;
      var foot = mk("div", "about-plan-foot");
      var metaEl = mk("span", "about-plan-meta");
      metaEl.setAttribute("data-plan-meta", "");
      foot.appendChild(metaEl);
      foot.appendChild(mk("span", "about-plan-hint", "支持标题、列表、待办、加粗、代码块、链接和表格"));

      card.appendChild(head);
      card.appendChild(toolbar);
      card.appendChild(editorWrap);
      card.appendChild(previewEl);
      card.appendChild(foot);

      var currentMode = "edit";
      var saveTimer = null;

      function updateMeta(updatedAt) {
        metaEl.textContent = (textarea.value ? textarea.value.length : 0) + " 字 · 上次保存：" + (updatedAt ? formatTime(updatedAt) : "—");
      }
      function persist(label) {
        plan.name = nameInput.value;
        plan.content = textarea.value;
        var hasContent = !!(plan.name.trim() || plan.content.trim());
        var now = new Date().toISOString();
        plan.updatedAt = hasContent ? now : "";
        savePlans();
        updateMeta(plan.updatedAt);
        statusEl.textContent = hasContent ? (label || "已保存") : "空白，未保存";
      }
      function flush() {
        clearTimeout(saveTimer);
        persist("已保存");
      }
      function scheduleSave() {
        plan.name = nameInput.value;
        plan.content = textarea.value;
        statusEl.textContent = "保存中…";
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          persist("已保存");
          if (currentMode === "preview") renderPreview();
        }, 450);
      }
      function renderPreview() {
        var html = renderMarkdown(textarea.value);
        if (html) previewEl.innerHTML = html;
        else previewEl.innerHTML = '<p class="about-plan-preview-empty">还没有内容，点「编辑」开始写。</p>';
      }
      function setMode(mode) {
        currentMode = mode === "preview" ? "preview" : "edit";
        [editBtn, previewBtn].forEach(function (btn) {
          var on = btn.getAttribute("data-plan-mode") === currentMode;
          btn.classList.toggle("is-active", on);
          btn.setAttribute("aria-selected", on ? "true" : "false");
        });
        editorWrap.hidden = currentMode !== "edit";
        previewEl.hidden = currentMode !== "preview";
        if (currentMode === "preview") renderPreview();
      }

      updateMeta(plan.updatedAt);
      nameInput.addEventListener("input", scheduleSave);
      nameInput.addEventListener("blur", flush);
      textarea.addEventListener("input", scheduleSave);
      textarea.addEventListener("blur", flush);
      editBtn.addEventListener("click", function () { setMode("edit"); });
      previewBtn.addEventListener("click", function () { flush(); setMode("preview"); });

      copyBtn.addEventListener("click", function () {
        flush();
        var md = buildPlanMarkdown(plan);
        if (!md.trim()) { statusEl.textContent = "还没有内容可复制"; return; }
        copyTextFallback(md, function (ok) {
          statusEl.textContent = ok ? "已复制 Markdown" : "复制失败，请手动复制";
          var old = copyBtn.textContent;
          copyBtn.textContent = ok ? "已复制 ✓" : "复制失败";
          setTimeout(function () { copyBtn.textContent = old; }, 1500);
        });
      });
      downloadBtn.addEventListener("click", function () {
        flush();
        var md = buildPlanMarkdown(plan);
        if (!md.trim()) { statusEl.textContent = "还没有内容可下载"; return; }
        triggerDownload(sanitizeFilename(plan.name || "未命名规划") + ".md", md);
        statusEl.textContent = "已下载 .md";
      });
      deleteBtn.addEventListener("click", function () {
        clearTimeout(saveTimer);
        var label = (plan.name || "").trim() || "未命名规划";
        if (!window.confirm("删除规划「" + label + "」？")) return;
        plans = plans.filter(function (p) { return p.id !== plan.id; });
        if (!plans.length) plans.push(blankPlan());
        savePlans();
        renderPlans();
        setGlobalStatus("已删除规划「" + label + "」");
      });

      setMode((plan.content || "").trim() ? "preview" : "edit");
      return card;
    }

    function renderPlans() {
      listEl.innerHTML = "";
      plans.forEach(function (plan) { listEl.appendChild(createCard(plan)); });
    }

    plans = loadPlans();
    if (!plans.length) plans.push(blankPlan());
    renderPlans();

    if (addBtn) {
      addBtn.addEventListener("click", function () {
        plans.push(blankPlan());
        renderPlans();
        var cards = listEl.querySelectorAll(".about-plan-card");
        var last = cards[cards.length - 1];
        if (last) {
          last.scrollIntoView({ behavior: "smooth", block: "center" });
          var nameField = last.querySelector("[data-plan-name]");
          if (nameField) nameField.focus();
        }
        setGlobalStatus("已新建规划，写完后会自动保存");
      });
    }

    if (downloadAllBtn) {
      downloadAllBtn.addEventListener("click", function () {
        var entries = planFileEntries();
        if (!entries.length) { setGlobalStatus("还没有可下载的规划"); return; }
        entries.forEach(function (entry, idx) {
          setTimeout(function () { triggerDownload(entry.filename, entry.markdown); }, idx * 160);
        });
        setGlobalStatus("已开始下载 " + entries.length + " 个 .md 文件（如果浏览器询问是否允许下载多个文件，请点允许）");
      });
    }

    if (saveFolderBtn) {
      if (typeof window.showDirectoryPicker !== "function") {
        saveFolderBtn.hidden = true;
      } else {
        saveFolderBtn.hidden = false;
        saveFolderBtn.addEventListener("click", function () {
          var entries = planFileEntries();
          if (!entries.length) { setGlobalStatus("还没有可保存的规划"); return; }
          if (typeof window.showDirectoryPicker !== "function") { setGlobalStatus("当前浏览器不支持直接写文件夹，请用「下载全部 .md」"); return; }
          var dirHandle;
          window.showDirectoryPicker({ mode: "readwrite", id: "about-plans", startIn: "documents" }).then(function (handle) {
            dirHandle = handle;
            var existing = [];
            return entries.reduce(function (chain, entry) {
              return chain.then(function () {
                return dirHandle.getFileHandle(entry.filename).then(function () { existing.push(entry.filename); }, function () { /* 文件不存在 */ });
              });
            }, Promise.resolve()).then(function () {
              if (existing.length && !window.confirm("目标文件夹里已有同名文件：\n" + existing.join("、") + "\n\n要覆盖吗？")) return false;
              return entries.reduce(function (chain2, entry) {
                return chain2.then(function () {
                  return dirHandle.getFileHandle(entry.filename, { create: true }).then(function (fh) {
                    return fh.createWritable().then(function (writable) {
                      return writable.write(entry.markdown).then(function () { return writable.close(); });
                    });
                  });
                });
              }, Promise.resolve()).then(function () {
                setGlobalStatus("已把 " + entries.length + " 个 .md 文件保存到所选文件夹");
              });
            });
          }).catch(function (err) {
            if (err && err.name === "AbortError") return;
            setGlobalStatus("没有保存：" + (err && err.message ? err.message : "浏览器拒绝了写入"));
          });
        });
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
