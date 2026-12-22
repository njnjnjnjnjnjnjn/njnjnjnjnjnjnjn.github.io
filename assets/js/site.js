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
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
