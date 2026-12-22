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
    var section = document.querySelector("[data-about-plan]");
    if (!section) return;
    var KEY = "dsh-about-plan";
    var input = section.querySelector("[data-plan-input]");
    var statusEl = section.querySelector("[data-plan-status]");
    var metaEl = section.querySelector("[data-plan-meta]");
    var copyBtn = section.querySelector("[data-plan-copy]");
    var clearBtn = section.querySelector("[data-plan-clear]");
    var saveTimer = null;

    function pad2(n) { return n < 10 ? "0" + n : "" + n; }
    function formatTime(iso) {
      if (!iso) return "—";
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "—";
      return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    }
    function readPlan() {
      try {
        var raw = localStorage.getItem(KEY);
        if (!raw) return null;
        var parsed = JSON.parse(raw);
        return parsed && typeof parsed.text === "string" ? parsed : null;
      } catch (e) { return null; }
    }
    function updateMeta(text, updatedAt) {
      if (metaEl) metaEl.textContent = (text ? text.length : 0) + " 字 · 上次保存：" + (updatedAt ? formatTime(updatedAt) : "—");
    }
    function persist(label) {
      var text = input.value;
      var now = new Date().toISOString();
      try {
        if (text.trim()) localStorage.setItem(KEY, JSON.stringify({ text: text, updatedAt: now }));
        else localStorage.removeItem(KEY);
      } catch (e) { /* 浏览器禁用本地存储时跳过 */ }
      updateMeta(text, text.trim() ? now : "");
      if (statusEl) statusEl.textContent = text.trim() ? (label || "已保存") : "空白，未保存";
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

    var saved = readPlan();
    if (saved) {
      input.value = saved.text;
      updateMeta(saved.text, saved.updatedAt);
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

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        clearTimeout(saveTimer);
        persist("已保存");
        if (!input.value.trim()) {
          if (statusEl) statusEl.textContent = "还没有内容可复制";
          return;
        }
        copyTextFallback(input.value, function (ok) {
          if (statusEl) statusEl.textContent = ok ? "已复制内容" : "复制失败，请手动复制";
          var old = copyBtn.textContent;
          copyBtn.textContent = ok ? "已复制 ✓" : "复制失败";
          setTimeout(function () { copyBtn.textContent = old; }, 1500);
        });
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (!input.value.trim()) return;
        if (!window.confirm("清空学习计划？")) return;
        input.value = "";
        clearTimeout(saveTimer);
        persist("已清空");
        input.focus();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
