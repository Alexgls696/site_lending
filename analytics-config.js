/**
 * Конфигурация систем веб-аналитики для лендинга веб-мессенджера «Поток»
 * Подключённые системы:
 *  - Яндекс.Метрика (114761237)
 *  - Google Analytics 4 (G-CBERZ8ZNXP)
 *  - Пиксель VK Рекламы (Top.Mail.Ru) — укажите ваш 7-значный ID в VK_PIXEL_ID
 */

window.POTOK_ANALYTICS_CONFIG = {
  YM_COUNTER_ID: 114761237,
  GA4_MEASUREMENT_ID: "G-CBERZ8ZNXP",
  GA4_DEBUG_MODE: true,
  VK_PIXEL_ID: "3828857" // <-- Вставьте сюда ID пикселя из кабинета VK Рекламы, например "3825927"
};

(function () {
  const cfg = window.POTOK_ANALYTICS_CONFIG;
  const eventLog = [];
  const params = new URLSearchParams(window.location.search);

  // ---------- Сохранение UTM-меток в sessionStorage ----------
  const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  const utmData = {};
  utmKeys.forEach((k) => {
    const val = params.get(k);
    if (val) {
      sessionStorage.setItem("potok_" + k, val);
    }
    const stored = sessionStorage.getItem("potok_" + k);
    if (stored) utmData[k] = stored;
  });

  // ---------- 1. Инициализация Яндекс.Метрики ----------
  if (cfg.YM_COUNTER_ID && Number(cfg.YM_COUNTER_ID) > 0) {
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) {
        if (document.scripts[j].src === r) { return; }
      }
      k = e.createElement(t); a = e.getElementsByTagName(t)[0];
      k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

    window.ym(Number(cfg.YM_COUNTER_ID), "init", {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true,
      ecommerce: "dataLayer"
    });
  }

  // ---------- 2. Инициализация Google Analytics 4 ----------
  if (cfg.GA4_MEASUREMENT_ID && cfg.GA4_MEASUREMENT_ID.trim() !== "") {
    const gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.GA4_MEASUREMENT_ID);
    document.head.appendChild(gaScript);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", cfg.GA4_MEASUREMENT_ID, {
      debug_mode: Boolean(cfg.GA4_DEBUG_MODE || params.get("ga_debug") === "1"),
      cookie_domain: window.location.hostname
    });
  }

  // ---------- 3. Инициализация Пикселя VK Рекламы (Top.Mail.Ru / _tmr) ----------
  const vkPixelId = cfg.VK_PIXEL_ID ? String(cfg.VK_PIXEL_ID).trim() : "";
  if (vkPixelId !== "" && /^\d+$/.test(vkPixelId)) {
    window._tmr = window._tmr || [];
    window._tmr.push({
      id: vkPixelId,
      type: "pageView",
      start: (new Date()).getTime()
    });

    (function (d, w, id) {
      if (d.getElementById(id)) return;
      var ts = d.createElement("script");
      ts.type = "text/javascript";
      ts.async = true;
      ts.id = id;
      ts.src = "https://top-fwz1.mail.ru/js/code.js";
      var f = function () {
        var s = d.getElementsByTagName("script")[0];
        s.parentNode.insertBefore(ts, s);
      };
      if (w.opera == "[object Opera]") {
        d.addEventListener("DOMContentLoaded", f, false);
      } else {
        f();
      }
    })(document, window, "tmr-code");
  }

  // Соответствие имён событий для GA4
  const GA4_EVENT_MAP = {
    signup_complete: "sign_up",
    tariff_select: "select_item",
    invite_link_created: "share",
    guide_download: "file_download"
  };

  // ---------- Единый метод отправки событий ----------
  window.PotokAnalytics = {
    getUtm: function () {
      return Object.assign({}, utmData);
    },
    getLog: function () {
      return eventLog.slice();
    },
    track: function (eventName, eventParams, callback) {
      const basePayload = Object.assign({}, eventParams || {}, utmData);
      const targets = [];

      let doneCalled = false;
      function finishOnce() {
        if (doneCalled) return;
        doneCalled = true;
        if (typeof callback === "function") callback();
      }

      // Google Analytics 4 (с transport_type: beacon, чтобы хит не обрывался при редиректе)
      const gaName = GA4_EVENT_MAP[eventName] || eventName;
      if (cfg.GA4_MEASUREMENT_ID && typeof window.gtag === "function") {
        const gaPayload = Object.assign(
          { send_to: cfg.GA4_MEASUREMENT_ID, transport_type: "beacon" },
          cfg.GA4_DEBUG_MODE || params.get("ga_debug") === "1" ? { debug_mode: true } : {},
          basePayload
        );
        window.gtag("event", gaName, gaPayload);
        targets.push("GA4:" + gaName);
      }

      // Пиксель VK Рекламы (JS-событие reachGoal)
      if (vkPixelId !== "" && /^\d+$/.test(vkPixelId)) {
        window._tmr = window._tmr || [];
        window._tmr.push({
          type: "reachGoal",
          id: vkPixelId,
          goal: eventName
        });
        targets.push("VK#" + vkPixelId);
      }

      // Яндекс.Метрика (используем встроенный callback Метрики перед редиректом + страховка 1500 мс)
      if (cfg.YM_COUNTER_ID && Number(cfg.YM_COUNTER_ID) > 0 && typeof window.ym === "function") {
        if (typeof callback === "function") {
          window.ym(Number(cfg.YM_COUNTER_ID), "reachGoal", eventName, basePayload, finishOnce);
          setTimeout(finishOnce, 1500);
        } else {
          window.ym(Number(cfg.YM_COUNTER_ID), "reachGoal", eventName, basePayload);
        }
        targets.push("YM#" + cfg.YM_COUNTER_ID);
      } else if (typeof callback === "function") {
        setTimeout(finishOnce, 300);
      }

      const timeStr = new Date().toTimeString().slice(0, 8);
      eventLog.push({ event: eventName, params: basePayload, targets: targets, time: timeStr });
      console.log("[PotokAnalytics]", eventName, basePayload, "->", targets.join(" | "));
    }
  };

  // ---------- Автотрекинг глубины прокрутки (75%) ----------
  let scroll75Fired = false;
  window.addEventListener("scroll", function () {
    if (scroll75Fired) return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) return;
    const pct = (window.scrollY / docHeight) * 100;
    if (pct >= 75) {
      scroll75Fired = true;
      window.PotokAnalytics.track("scroll_75", { percent: 75 });
    }
  }, { passive: true });
})();
