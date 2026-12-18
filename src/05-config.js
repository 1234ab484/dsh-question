
    var CONFIG_KEY = "dsh-question:config";
    var DIAG_KEY = "dsh-question:diag";
    var DIAG_WINDOW = "__DSH_QUESTION_DIAG__";
    var TIP_ID = "dsh-tq-tooltip";
    var VERSION = __VERSION__;

    var CONFIG_DEFAULTS = {
      ellipsisLines: 2,
      tooltipDelayMs: 160,
      tooltipMaxWidth: 392,
      keepNumbers: false,
      motion: true,
      language: "auto",
      touchDetails: true,
      navigator: true,
      autoSubmitSingle: true
    };

    var PREFIX = {
      zh: "其他：",
      ja: "その他：",
      ko: "기타：",
      en: "Other: "
    };

    function clampNumber(value, lo, hi, fallback) {
      var n = Number(value);
      if (!isFinite(n)) return fallback;
      return Math.min(hi, Math.max(lo, n));
    }

    function normalizeLanguage(value) {
      var v = String(value || "").toLowerCase();
      if (v.indexOf("zh") === 0) return "zh";
      if (v.indexOf("ja") === 0) return "ja";
      if (v.indexOf("ko") === 0) return "ko";
      if (v.indexOf("en") === 0) return "en";
      return "";
    }

    function sanitizeConfig(raw, base) {
      var cfg = {};
      var keys = Object.keys(CONFIG_DEFAULTS);
      for (var i = 0; i < keys.length; i += 1) {
        var key = keys[i];
        cfg[key] = base[key];
      }
      if (!raw || typeof raw !== "object") return cfg;
      if (raw.ellipsisLines !== void 0) cfg.ellipsisLines = clampNumber(raw.ellipsisLines, 1, 5, cfg.ellipsisLines);
      if (raw.tooltipDelayMs !== void 0) cfg.tooltipDelayMs = clampNumber(raw.tooltipDelayMs, 0, 1500, cfg.tooltipDelayMs);
      if (raw.tooltipMaxWidth !== void 0) cfg.tooltipMaxWidth = clampNumber(raw.tooltipMaxWidth, 240, 720, cfg.tooltipMaxWidth);
      if (typeof raw.keepNumbers === "boolean") cfg.keepNumbers = raw.keepNumbers;
      if (typeof raw.motion === "boolean") cfg.motion = raw.motion;
      if (typeof raw.touchDetails === "boolean") cfg.touchDetails = raw.touchDetails;
      if (typeof raw.navigator === "boolean") cfg.navigator = raw.navigator;
      if (typeof raw.autoSubmitSingle === "boolean") cfg.autoSubmitSingle = raw.autoSubmitSingle;
      if (typeof raw.language === "string") {
        var lang = raw.language === "auto" ? "auto" : normalizeLanguage(raw.language);
        if (lang) cfg.language = lang;
      }
      return cfg;
    }

    function readConfig() {
      var cfg = sanitizeConfig(null, CONFIG_DEFAULTS);
      var stored = null;
      try {
        stored = JSON.parse(window.localStorage.getItem(CONFIG_KEY) || "null");
      } catch (error) {
        stored = null;
      }
      cfg = sanitizeConfig(stored, cfg);
      cfg = sanitizeConfig(window.__DSH_QUESTION_CONFIG__, cfg);
      return cfg;
    }

    function saveConfig(patch) {
      var next = sanitizeConfig(patch, readConfig());
      try {
        window.localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
      } catch (error) {
        /* private mode: keep the in-memory value only */
      }
      return next;
    }

    function prefersReducedMotion() {
      try {
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      } catch (error) {
        return false;
      }
    }

    function isCoarsePointer() {
      try {
        return window.matchMedia("(hover: none), (pointer: coarse)").matches;
      } catch (error) {
        return false;
      }
    }

    function otherPrefix(cfg) {
      var language = cfg && cfg.language && cfg.language !== "auto" ? cfg.language : "";
      if (!language) {
        try {
          language = document.documentElement.getAttribute("lang") || navigator.language || "";
        } catch (error) {
          language = "";
        }
      }
      var norm = normalizeLanguage(language);
      return PREFIX[norm] || PREFIX.en;
    }

    function applyConfig(cfg) {
      try {
        var root = document.documentElement;
        root.style.setProperty("--dsh-tq-lines", String(cfg.ellipsisLines));
        root.style.setProperty("--dsh-tq-max-width", cfg.tooltipMaxWidth + "px");
        root.setAttribute("data-dsh-tq-motion", cfg.motion && !prefersReducedMotion() ? "1" : "0");
        root.setAttribute("data-dsh-tq-keep-numbers", cfg.keepNumbers ? "1" : "0");
      } catch (error) {
        /* non-browser environments */
      }
    }

    function resetConfigVars() {
      try {
        var root = document.documentElement;
        root.style.removeProperty("--dsh-tq-lines");
        root.style.removeProperty("--dsh-tq-max-width");
        root.removeAttribute("data-dsh-tq-motion");
        root.removeAttribute("data-dsh-tq-keep-numbers");
      } catch (error) {
        /* ignore */
      }
    }

    function diag(level, message, detail) {
      var entry = { t: new Date().toISOString(), level: level, message: message };
      if (detail !== void 0) entry.detail = detail;
      try {
        var log = window[DIAG_WINDOW] || (window[DIAG_WINDOW] = []);
        log.push(entry);
        if (log.length > 80) log.shift();
      } catch (error) {
        /* ignore */
      }
      try {
        var stored = JSON.parse(window.localStorage.getItem(DIAG_KEY) || "[]");
        if (!Array.isArray(stored)) stored = [];
        stored.push(entry);
        if (stored.length > 80) stored = stored.slice(stored.length - 80);
        window.localStorage.setItem(DIAG_KEY, JSON.stringify(stored));
      } catch (error) {
        /* ignore */
      }
      if (level === "error" && typeof console !== "undefined") {
        console.warn("[dsh-question] " + message, detail === void 0 ? "" : detail);
      }
    }
