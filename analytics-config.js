/**
 * Конфигурация систем веб-аналитики для лендинга веб-мессенджера «Поток»
 * -----------------------------------------------------------------------
 * ИНСТРУКЦИЯ:
 * 1. Создайте счётчики в Яндекс.Метрике, Google Analytics 4 и VK Рекламе.
 * 2. Подставьте ваши реальные идентификаторы в объект POTOK_ANALYTICS_CONFIG ниже.
 * 3. Если преподаватель добавит 4-й и 5-й трекеры — вставьте их ID/код в слоты EXTRA_TRACKER_4 и EXTRA_TRACKER_5.
 */

window.POTOK_ANALYTICS_CONFIG = {
  // 1. Яндекс.Метрика: вставьте числовой ID счётчика (например, 105612283). 0 = выключено.
  YM_COUNTER_ID: 0,

  // 2. Google Analytics 4: вставьте Measurement ID (например, "G-XXXXXXXXXX"). "" = выключено.
  GA4_MEASUREMENT_ID: "",

  // 3. VK Пиксель (VK Реклама / Top.Mail.Ru): вставьте ID пикселя (например, "3512345"). "" = выключено.
  VK_PIXEL_ID: "",

  // 4. Резервный слот № 4 (например, Microsoft Clarity Project ID или Top.Mail.Ru)
  EXTRA_TRACKER_4: {
    enabled: false,
    name: "Tracker_4",
    id: ""
  },

  // 5. Резервный слот № 5 (например, Roistat / Calltouch / МТС Маркетолог)
  EXTRA_TRACKER_5: {
    enabled: false,
    name: "Tracker_5",
    id: ""
  }
};

(function () {
  const cfg = window.POTOK_ANALYTICS_CONFIG;
  const eventLog = [];

  // ---------- Сохранение UTM-меток в sessionStorage ----------
  const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  const params = new URLSearchParams(window.location.search);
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
    window.gtag("config", cfg.GA4_MEASUREMENT_ID, { debug_mode: true });
  }

  // ---------- 3. Инициализация VK Пикселя (VK Ads / Top.Mail.Ru) ----------
  if (cfg.VK_PIXEL_ID && String(cfg.VK_PIXEL_ID).trim() !== "") {
    window._tmr = window._tmr || [];
    window._tmr.push({
      id: String(cfg.VK_PIXEL_ID),
      type: "pageView",
      start: new Date().getTime()
    });
    const tmrScript = document.createElement("script");
    tmrScript.async = true;
    tmrScript.id = "tmr-code";
    tmrScript.src = "https://top-fwz1.mail.ru/js/code.js";
    document.head.appendChild(tmrScript);
  }

  // ---------- 4–5. Зарезервированные слоты под дополнительные трекеры ----------
  if (cfg.EXTRA_TRACKER_4 && cfg.EXTRA_TRACKER_4.enabled && cfg.EXTRA_TRACKER_4.id) {
    // Пример: вставьте сюда скрипт инициализации 4-го трекера (например, Microsoft Clarity)
    console.info("[PotokAnalytics] Слот 4 активен:", cfg.EXTRA_TRACKER_4.name, cfg.EXTRA_TRACKER_4.id);
  }
  if (cfg.EXTRA_TRACKER_5 && cfg.EXTRA_TRACKER_5.enabled && cfg.EXTRA_TRACKER_5.id) {
    // Пример: вставьте сюда скрипт инициализации 5-го трекера (например, Roistat / Calltouch)
    console.info("[PotokAnalytics] Слот 5 активен:", cfg.EXTRA_TRACKER_5.name, cfg.EXTRA_TRACKER_5.id);
  }

  // Соответствие имён событий для GA4 и VK Пикселя
  const GA4_EVENT_MAP = {
    signup_complete: "sign_up",
    tariff_select: "select_item",
    invite_link_created: "share",
    guide_download: "file_download"
  };
  const VK_EVENT_MAP = {
    signup_complete: "registration"
  };

  // ---------- Обновление встроенной панели отладки ----------
  function renderDebugLog() {
    const list = document.getElementById("debug-event-list");
    const badge = document.getElementById("debug-count-badge");
    if (badge) badge.textContent = String(eventLog.length);
    if (!list) return;
    list.innerHTML = eventLog
      .slice()
      .reverse()
      .map(
        (item) =>
          `<div class="debug-item">` +
          `<div class="debug-item-top"><strong>${item.event}</strong><span>${item.time}</span></div>` +
          `<div class="debug-item-meta">Каналы: ${item.targets.join(", ")}</div>` +
          (Object.keys(item.params).length
            ? `<div class="debug-item-params">${JSON.stringify(item.params)}</div>`
            : "") +
          `</div>`
      )
      .join("");
  }

  // ---------- Единый метод отправки событий ----------
  window.PotokAnalytics = {
    getUtm: function () {
      return Object.assign({}, utmData);
    },
    getStatus: function () {
      return {
        ym: Boolean(cfg.YM_COUNTER_ID && Number(cfg.YM_COUNTER_ID) > 0),
        ga4: Boolean(cfg.GA4_MEASUREMENT_ID && cfg.GA4_MEASUREMENT_ID.trim() !== ""),
        vk: Boolean(cfg.VK_PIXEL_ID && String(cfg.VK_PIXEL_ID).trim() !== ""),
        slot4: Boolean(cfg.EXTRA_TRACKER_4 && cfg.EXTRA_TRACKER_4.enabled),
        slot5: Boolean(cfg.EXTRA_TRACKER_5 && cfg.EXTRA_TRACKER_5.enabled)
      };
    },
    track: function (eventName, eventParams, callback) {
      const payload = Object.assign({}, eventParams || {}, utmData);
      const targets = [];

      // Яндекс.Метрика
      if (cfg.YM_COUNTER_ID && Number(cfg.YM_COUNTER_ID) > 0 && typeof window.ym === "function") {
        window.ym(Number(cfg.YM_COUNTER_ID), "reachGoal", eventName, payload);
        targets.push("YM#" + cfg.YM_COUNTER_ID);
      } else {
        targets.push("YM(demo)");
      }

      // Google Analytics 4
      const gaName = GA4_EVENT_MAP[eventName] || eventName;
      if (cfg.GA4_MEASUREMENT_ID && typeof window.gtag === "function") {
        window.gtag("event", gaName, payload);
        targets.push("GA4:" + gaName);
      } else {
        targets.push("GA4(demo:" + gaName + ")");
      }

      // VK Пиксель
      const vkName = VK_EVENT_MAP[eventName] || eventName;
      if (cfg.VK_PIXEL_ID && Array.isArray(window._tmr)) {
        window._tmr.push({
          type: "reachGoal",
          id: String(cfg.VK_PIXEL_ID),
          goal: vkName
        });
        targets.push("VK:" + vkName);
      } else {
        targets.push("VK(demo:" + vkName + ")");
      }

      const now = new Date();
      const timeStr = now.toTimeString().slice(0, 8);
      eventLog.push({ event: eventName, params: payload, targets: targets, time: timeStr });
      console.log("[PotokAnalytics]", eventName, payload, "->", targets.join(" | "));
      renderDebugLog();

      if (typeof callback === "function") {
        setTimeout(callback, 220);
      }
    }
  };

  // ---------- Автотрекинг глубины прокрутки (75%) и времени (60 с) ----------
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

  setTimeout(function () {
    window.PotokAnalytics.track("time_60s", { seconds: 60 });
  }, 60000);

  // Фиксация просмотра страницы в локальном логе при загрузке
  document.addEventListener("DOMContentLoaded", function () {
    const status = window.PotokAnalytics.getStatus();
    const statusBox = document.getElementById("debug-tracker-status");
    if (statusBox) {
      statusBox.innerHTML =
        `<span>YM: ${status.ym ? "ON" : "не задан"}</span>` +
        `<span>GA4: ${status.ga4 ? "ON" : "не задан"}</span>` +
        `<span>VK: ${status.vk ? "ON" : "не задан"}</span>`;
    }
    window.PotokAnalytics.track("page_view_init", { path: window.location.pathname });
  });
})();
