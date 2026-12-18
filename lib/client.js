/* dsh-question — 浏览器侧 bundle（CJS 工厂，供 DSH Web 客户端 ModuleLoader 注入）。
 *
 * 纯呈现层插件：不改模型可见的工具 schema，也不替换提问卡片的 React 组件，只做两件事：
 *   1. 样式：选项行只显示重点（label），详细说明（description）收进悬停浮窗，「其他：」替掉铅笔图标；
 *   2. 事件委托 + 固定定位浮窗：悬停/聚焦选项时按需读取 DOM 里仍在的 description 文本；
 *      触屏下改为点 ⓘ / 长按打开底部详情，并叠加多题导航与诊断日志。
 * 不在 React 树里插节点，所以选择、翻页、重渲染都不会把增强冲掉；
 * apply 幂等（window.__DSH_QUESTION_CARD__ 记录上一代 disposer），HMR 重载不会叠加监听器。
 *
 * ⚠️ 本文件由 scripts/build.cjs 生成，不要手改；改 src/ 下的片段后重新 build。
 */
window.__ModuleLoader__.load({
  id: "dsh-question",
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;

    var CONFIG_KEY = "dsh-question:config";
    var DIAG_KEY = "dsh-question:diag";
    var DIAG_WINDOW = "__DSH_QUESTION_DIAG__";
    var TIP_ID = "dsh-tq-tooltip";
    var VERSION = "0.3.1";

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


    "use strict";

    var GLOBAL_KEY = "__DSH_QUESTION_CARD__";
    var STYLE_NAME = "dsh-question/dsh-question.css";
    var TIP_CLASS = "dsh-tq-tip";
    var SHOW_DELAY_MS = 160;
    var CSS = "/* dsh-question — 悬停式提问卡片（样式层）\n *\n * 作用域：只命中 ask_user_question 的提问卡片——它的外层 .frame 带 data-question-key，\n * 这是 DSH 客户端的稳定语义钩子；其余界面（如 plan-review 卡片）不受影响。\n *\n * 设计：\n *  1. 选项行里原本内联的 description 收进悬停浮窗，行内只留「重点」（label）；\n *  2. label 最多两行，超出省略——完整内容在浮窗里看；\n *  3. 自定义答案行以「其他：」开头（替掉铅笔图标），让自由输入一眼可见；\n *  4. 带详细说明的选项右上角显示一个 ⓘ 提示可悬停。\n */\n\n/* ① 行内详细说明不再占位：文本仍留在 DOM 里，由 client.js 的浮窗读取。 */\n[data-question-key] button[role=\"radio\"] [class*=\"_description\"],\n[data-question-key] button[role=\"checkbox\"] [class*=\"_description\"] {\n  display: none !important;\n}\n\n/* ①-b DSH 0.3+ 原生「展开说明」按钮：说明已被本插件收进浮层，隐藏它避免出现一个失效按钮。 */\n[data-question-key] [class*=\"_optionRow\"] [class*=\"_descriptionToggle\"] {\n  display: none !important;\n}\n\n/* ② 选项重点最多两行，超出用省略号。 */\n[data-question-key] button[role=\"radio\"] [class*=\"_optionLabel\"],\n[data-question-key] button[role=\"checkbox\"] [class*=\"_optionLabel\"] {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: var(--dsh-tq-lines, 2);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  overflow-wrap: anywhere;\n}\n\n/* ③ 悬停提示的可视暗示：有详细说明的选项在行尾显示 ⓘ。 */\n[data-question-key] button[role=\"radio\"]:has([class*=\"_description\"])::after,\n[data-question-key] button[role=\"checkbox\"]:has([class*=\"_description\"])::after {\n  content: \"\\24D8\";\n  flex: 0 0 auto;\n  margin-left: auto;\n  padding-left: 8px;\n  color: var(--dsw-alias-label-tertiary, #8a8a8a);\n  font-size: 12px;\n  line-height: 24px;\n  font-weight: 400;\n}\n\n/* ④ 单选：序号圆片改成圆形单选框（未选=空心圆环，选中=实心圆）。 */\n[data-question-key] button[role=\"radio\"] > [class*=\"_number\"] {\n  box-sizing: border-box;\n  width: 26px;\n  height: 26px;\n  flex: 0 0 26px;\n  aspect-ratio: 1 / 1;\n  padding: 0;\n  margin-top: -1px;\n  border-radius: 50%;\n  corner-shape: round;\n  border: 2px solid var(--dsw-alias-border-l4, rgba(255, 255, 255, 0.3));\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #9a9a9a);\n  font-size: 13px;\n  line-height: 1;\n  font-weight: 500;\n  display: grid;\n  place-items: center;\n}\n\n[data-question-key] button[role=\"radio\"][aria-checked=\"true\"] > [class*=\"_number\"] {\n  border-color: var(--dsw-alias-state-business-primary, #4f8cff);\n  background: var(--dsw-alias-state-business-primary, #4f8cff);\n  color: var(--dsw-alias-label-primary-foreground, #111);\n}\n\n/* ⑤ 「其他：」替掉铅笔/序号图标。 */\n[data-question-key] [class*=\"_customRow\"]::before {\n  content: var(--dsh-question-other-prefix, \"\\5176\\4ED6\\FF1A\");\n  flex: 0 0 auto;\n  color: var(--dsw-alias-label-secondary, #9a9a9a);\n  font-size: 14px;\n  line-height: 24px;\n  font-weight: 500;\n  white-space: nowrap;\n}\n\n[data-question-key] [class*=\"_customRow\"] > [class*=\"_number\"],\n[data-question-key] [class*=\"_customRow\"] > [class*=\"_checkbox\"] {\n  display: none !important;\n}\n\n/* ⑤ 浮窗：由 client.js 定位到选项行旁边。 */\n.dsh-tq-tip {\n  position: fixed;\n  z-index: 2147483000;\n  box-sizing: border-box;\n  max-width: min(var(--dsh-tq-max-width, 392px), calc(100vw - 24px));\n  padding: 10px 12px;\n  border-radius: 12px;\n  border: 1px solid var(--dsw-alias-border-l2-darkmode-thin, var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.12)));\n  background: var(--dsw-alias-bg-module-platform, #353638);\n  color: var(--dsw-alias-label-primary, #ededed);\n  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.42), 0 2px 8px rgba(0, 0, 0, 0.28);\n  font-size: 13px;\n  line-height: 20px;\n  letter-spacing: 0.01em;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n  pointer-events: none;\n  opacity: 0;\n  transform: translateY(3px);\n  transition: opacity 0.12s ease, transform 0.12s ease;\n}\n\n.dsh-tq-tip[data-show=\"1\"] {\n  opacity: 1;\n  transform: translateY(0);\n}\n\n.dsh-tq-tip .dsh-tq-tip__title {\n  margin-bottom: 4px;\n  font-weight: 600;\n  color: var(--dsw-alias-label-primary, #ededed);\n}\n\n.dsh-tq-tip .dsh-tq-tip__body {\n  color: var(--dsw-alias-label-secondary, #b9b9b9);\n}\n\n/* ⑥ 问题导航：让「上一题 / 下一题」在卡片里明确可点，多题批次来回切换不靠猜。 */\n[data-question-key] [class*=\"_pager\"] {\n  gap: 8px;\n}\n\n[data-question-key] [class*=\"_pager\"] button {\n  width: 28px;\n  height: 28px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.16));\n  border-radius: 999px;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #9d9d9d);\n  transition: background-color 0.12s, border-color 0.12s, color 0.12s;\n}\n\n[data-question-key] [class*=\"_pager\"] button:hover:not(:disabled) {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.07));\n  border-color: var(--dsw-alias-border-l4, rgba(255, 255, 255, 0.2));\n  color: var(--dsw-alias-label-primary, #e8e8e8);\n}\n\n[data-question-key] [class*=\"_pager\"] button:disabled {\n  opacity: 0.35;\n  cursor: default;\n}\n\n[data-question-key] [class*=\"_progress\"] {\n  color: var(--dsw-alias-label-secondary, #9d9d9d);\n  font-variant-numeric: tabular-nums;\n  font-size: 13px;\n}\n\n/* ⑥ 触屏：详情改为底部卡片，点击行尾 ⓘ 或长按选项打开。 */\n.dsh-tq-tip[data-mode=\"sheet\"] {\n  left: 16px;\n  right: 16px;\n  top: auto;\n  bottom: 24px;\n  max-width: none;\n  padding: 16px 18px;\n  border-radius: 16px;\n  font-size: 14px;\n  line-height: 22px;\n  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.55);\n  border-color: rgba(255, 255, 255, 0.14);\n}\n\n.dsh-tq-tip[data-mode=\"sheet\"] .dsh-tq-tip__title {\n  font-size: 14px;\n}\n\n.dsh-tq-tip[data-mode=\"sheet\"] .dsh-tq-tip__body {\n  color: var(--dsw-alias-label-primary, #e8e8e8);\n}\n\n/* ⑦ 多题导航浮层：卡片右上角，可直接点击切题。 */\n.dsh-tq-nav {\n  position: fixed;\n  z-index: 2147482999;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 5px 8px;\n  border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.14));\n  background: var(--dsw-specific-input-major, #212121);\n  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.38);\n  color: var(--dsw-alias-label-secondary, #9aa6b5);\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  pointer-events: auto;\n}\n\n.dsh-tq-nav[hidden] {\n  display: none !important;\n}\n\n.dsh-tq-nav button {\n  width: 26px;\n  height: 26px;\n  padding: 0;\n  border-radius: 50%;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.14));\n  background: transparent;\n  color: var(--dsw-alias-label-primary, #e8e8e8);\n  font-size: 15px;\n  line-height: 1;\n  display: grid;\n  place-items: center;\n  cursor: pointer;\n}\n\n.dsh-tq-nav button:hover:not(:disabled) {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));\n}\n\n.dsh-tq-nav button:disabled {\n  opacity: 0.35;\n  cursor: default;\n}\n\n/* ⑧ 保留自定义行的序号图标（配置项 keepNumbers）。 */\nhtml[data-dsh-tq-keep-numbers=\"1\"] [data-question-key] [class*=\"_customRow\"] > [class*=\"_number\"] {\n  display: grid !important;\n}\n\nhtml[data-dsh-tq-keep-numbers=\"1\"] [data-question-key] [class*=\"_customRow\"]::before {\n  content: none !important;\n}\n\n/* ⑨ 动效开关：配置 motion=false 或系统 prefers-reduced-motion 时关闭过渡。 */\nhtml[data-dsh-tq-motion=\"0\"] .dsh-tq-tip,\nhtml[data-dsh-tq-motion=\"0\"] [data-question-key] [class*=\"_option\"],\nhtml[data-dsh-tq-motion=\"0\"] [data-question-key] [class*=\"_pager\"] button {\n  transition: none !important;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .dsh-tq-tip,\n  [data-question-key] [class*=\"_option\"],\n  [data-question-key] [class*=\"_pager\"] button {\n    transition: none !important;\n  }\n}\n\n@media print {\n  .dsh-tq-nav,\n  .dsh-tq-tip {\n    display: none !important;\n  }\n}\n";

    function classNameOf(el) {
      try {
        var value = el && el.className;
        return typeof value === "string" ? value : "";
      } catch (error) {
        return "";
      }
    }

    function hasToken(el, suffix) {
      var classes = classNameOf(el).split(/\s+/);
      for (var i = 0; i < classes.length; i += 1) {
        var token = classes[i];
        if (token === suffix) return true;
        if (token.slice(-(suffix.length + 1)) === "_" + suffix) return true;
      }
      return false;
    }

    function textOf(el) {
      return (el && el.textContent ? String(el.textContent) : "").replace(/\s+/g, " ").trim();
    }

    function closestOption(node) {
      var el = node && node.nodeType === 3 ? node.parentElement : node;
      if (!el || typeof el.closest !== "function") return null;
      if (!el.closest("[data-question-key]")) return null;
      var button = el.closest('button[role="radio"], button[role="checkbox"]');
      return button && hasToken(button, "option") ? button : null;
    }

    function readOption(button) {
      var spans = button.querySelectorAll("span");
      var labelEl = null;
      var descEl = button.querySelector("[data-option-description]");
      for (var i = 0; i < spans.length; i += 1) {
        var span = spans[i];
        if (labelEl === null && hasToken(span, "optionLabel")) {
          labelEl = span;
        } else if (descEl === null && hasToken(span, "description")) {
          descEl = span;
        }
      }
      if (labelEl === null) return null;
      var clamped = labelEl.scrollHeight > labelEl.clientHeight + 1;
      var description = descEl === null ? "" : textOf(descEl);
      if (!description && !clamped) return null;
      return { label: textOf(labelEl), description: description, clamped: clamped };
    }

    function createTip() {
      var tip = document.createElement("div");
      tip.className = TIP_CLASS;
      tip.setAttribute("role", "tooltip");
      tip.setAttribute("data-show", "0");
      return tip;
    }

    function renderTip(tip, data) {
      tip.textContent = "";
      if (data.clamped && data.label) {
        var title = document.createElement("div");
        title.className = "dsh-tq-tip__title";
        title.textContent = data.label;
        tip.appendChild(title);
      }
      if (data.description) {
        var body = document.createElement("div");
        body.className = "dsh-tq-tip__body";
        body.textContent = data.description;
        tip.appendChild(body);
      }
    }

    function placeTip(tip, button) {
      tip.style.left = "0px";
      tip.style.top = "0px";
      var rect = button.getBoundingClientRect();
      var tipRect = tip.getBoundingClientRect();
      var gap = 8;
      var viewportWidth = window.innerWidth || document.documentElement.clientWidth;
      var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      var top = rect.top - tipRect.height - gap;
      if (top < 8) top = rect.bottom + gap;
      if (top + tipRect.height > viewportHeight - 8) top = Math.max(8, viewportHeight - tipRect.height - 8);
      var left = Math.min(rect.left, viewportWidth - tipRect.width - 12);
      if (left < 12) left = 12;
      tip.style.left = Math.round(left) + "px";
      tip.style.top = Math.round(top) + "px";
    }

    function injectStyle() {
      var selector = "style[data-plugin-css=" + JSON.stringify(STYLE_NAME) + "]";
      var existing = document.querySelector(selector);
      if (existing !== null) return existing;
      var tag = document.createElement("style");
      tag.dataset.plugin = "dsh-question";
      tag.dataset.pluginCss = STYLE_NAME;
      tag.textContent = CSS;
      document.head.appendChild(tag);
      return tag;
    }

    function apply(ctx) {
      var previous = window[GLOBAL_KEY];
      if (previous && typeof previous.dispose === "function") {
        try {
          previous.dispose();
        } catch (error) {
          /* a previous generation is already gone */
        }
      }

      var cfg = readConfig();
      var disposers = [];
      var disposed = false;
      var tip = createTip();
      var styleTag = injectStyle();
      var currentButton = null;
      var visible = false;
      var tipMode = "floating";
      var showTimer = 0;
      var navTimer = 0;
      var longPressTimer = 0;
      var suppressClick = false;
      var describedButton = null;
      var describedPrev = null;
      var autoSubmitTimer = 0;
      var autoSubmitSeq = 0;
      var checkedCards = typeof WeakSet === "function" ? new WeakSet() : null;
      var nav = null;

      var mountRoot = document.body || document.documentElement;
      tip.id = TIP_ID;
      tip.setAttribute("aria-hidden", "true");
      mountRoot.appendChild(tip);

      applyConfig(cfg);
      disposers.push(function () {
        resetConfigVars();
      });

      function syncPrefix() {
        try {
          document.documentElement.style.setProperty("--dsh-question-other-prefix", JSON.stringify(otherPrefix(cfg)));
        } catch (error) {
          /* non-browser environments: the CSS fallback still applies */
        }
      }
      syncPrefix();

      var languageObserver = null;
      if (typeof MutationObserver === "function") {
        languageObserver = new MutationObserver(function () {
          syncPrefix();
          scheduleNavigator();
        });
        languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      }
      disposers.push(function () {
        if (languageObserver !== null) languageObserver.disconnect();
        document.documentElement.style.removeProperty("--dsh-question-other-prefix");
      });

      var motionQuery = null;
      function onMotionChange() {
        applyConfig(cfg);
      }
      try {
        motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      } catch (error) {
        motionQuery = null;
      }
      if (motionQuery !== null && typeof motionQuery.addEventListener === "function") {
        motionQuery.addEventListener("change", onMotionChange);
        disposers.push(function () {
          motionQuery.removeEventListener("change", onMotionChange);
        });
      }

      disposers.push(function () {
        if (tip.parentNode !== null) tip.parentNode.removeChild(tip);
      });
      disposers.push(function () {
        if (styleTag.parentNode !== null) styleTag.parentNode.removeChild(styleTag);
      });

      function clearDescribed() {
        if (describedButton !== null) {
          try {
            if (describedPrev === null) {
              describedButton.removeAttribute("aria-describedby");
            } else {
              describedButton.setAttribute("aria-describedby", describedPrev);
            }
          } catch (error) {
            /* ignore */
          }
          describedButton = null;
          describedPrev = null;
        }
      }

      function cancel() {
        if (showTimer !== 0) {
          window.clearTimeout(showTimer);
          showTimer = 0;
        }
        currentButton = null;
        if (visible) {
          visible = false;
          tip.setAttribute("data-show", "0");
          tip.setAttribute("aria-hidden", "true");
        }
        clearDescribed();
      }

      function showTip(button, data, mode) {
        renderTip(tip, data);
        tip.setAttribute("data-mode", mode);
        tipMode = mode;
        if (mode === "floating") {
          tip.style.left = "0px";
          tip.style.top = "0px";
          placeTip(tip, button);
        } else {
          tip.style.left = "";
          tip.style.top = "";
        }
        visible = true;
        tip.setAttribute("data-show", "1");
        tip.setAttribute("aria-hidden", "false");
        if (describedButton !== button) {
          clearDescribed();
          describedButton = button;
          try {
            describedPrev = button.getAttribute("aria-describedby");
            button.setAttribute("aria-describedby", TIP_ID);
          } catch (error) {
            /* ignore */
          }
        }
      }

      function showFor(button, immediate, mode) {
        if (disposed || button === currentButton) return;
        cancel();
        var data = readOption(button);
        if (data === null) return;
        currentButton = button;
        var fire = function () {
          showTimer = 0;
          if (disposed || currentButton !== button || !button.isConnected) return;
          showTip(button, data, mode || (isCoarsePointer() ? "sheet" : "floating"));
        };
        var delay = immediate ? 0 : cfg.tooltipDelayMs;
        if (delay <= 0) fire();
        else showTimer = window.setTimeout(fire, delay);
      }

      function clearLongPress() {
        if (longPressTimer !== 0) {
          window.clearTimeout(longPressTimer);
          longPressTimer = 0;
        }
      }

      function onMouseOver(event) {
        if (isCoarsePointer()) return;
        var button = closestOption(event.target);
        if (button === null) {
          if (currentButton !== null && !(event.relatedTarget && currentButton.contains(event.relatedTarget))) cancel();
          return;
        }
        showFor(button, false, "floating");
      }

      function onMouseOut(event) {
        if (isCoarsePointer()) return;
        var button = closestOption(event.target);
        if (button === null) return;
        if (event.relatedTarget && button.contains(event.relatedTarget)) return;
        if (button === currentButton) cancel();
      }

      function onFocusIn(event) {
        if (isCoarsePointer()) return;
        var button = closestOption(event.target);
        if (button !== null) showFor(button, true, "floating");
      }

      function onFocusOut(event) {
        if (isCoarsePointer()) return;
        var button = closestOption(event.target);
        if (button !== null && button === currentButton) cancel();
      }

      function onTouchStart(event) {
        if (!cfg.touchDetails || event.touches.length !== 1) return;
        var touch = event.touches[0];
        var button = closestOption(event.target);
        if (button === null) {
          if (visible) cancel();
          return;
        }
        var rect = button.getBoundingClientRect();
        if (touch.clientX >= rect.right - 52) {
          var data = readOption(button);
          if (data !== null) {
            event.preventDefault();
            event.stopPropagation();
            suppressClick = true;
            showFor(button, true, "sheet");
          }
          return;
        }
        clearLongPress();
        longPressTimer = window.setTimeout(function () {
          longPressTimer = 0;
          var info = readOption(button);
          if (info !== null) {
            suppressClick = true;
            showFor(button, true, "sheet");
          }
        }, 450);
      }

      function onTouchMove() {
        clearLongPress();
      }

      function onTouchEnd() {
        clearLongPress();
      }

      function cancelAutoSubmit() {
        autoSubmitSeq += 1;
        if (autoSubmitTimer !== 0) {
          window.clearTimeout(autoSubmitTimer);
          autoSubmitTimer = 0;
        }
      }

      /**
       * On a final / single-question single-select card, DSH records the radio choice
       * but still expects the footer action. Submit it right after the user chooses.
       * Non-final questions already advance natively (and the progress label changes);
       * multi-select must stay open for more choices.
       */
      function scheduleAutoSubmit(button) {
        if (!cfg.autoSubmitSingle) return;
        if (button.getAttribute("role") !== "radio" || button.disabled) return;
        var card = visibleQuestionCard();
        if (card === null || !card.contains(button)) return;
        var before = questionProgressOf(card);
        if (before.total > 1 && before.index < before.total) return;
        var seq = autoSubmitSeq + 1;
        autoSubmitSeq = seq;
        if (autoSubmitTimer !== 0) window.clearTimeout(autoSubmitTimer);
        autoSubmitTimer = window.setTimeout(function () {
          autoSubmitTimer = 0;
          if (disposed || seq !== autoSubmitSeq || !cfg.autoSubmitSingle) return;
          var current = visibleQuestionCard();
          if (current !== card || !card.isConnected) return;
          var after = questionProgressOf(card);
          if (after.index !== before.index) return;
          if (card.querySelector('button[role="radio"][aria-checked="true"]') === null) return;
          var primary = primaryActionOf(card);
          if (primary === null || primary.disabled) return;
          diag("info", "auto-submit single-select", { question: after.index, total: after.total });
          primary.click();
        }, 90);
      }

      function onClick(event) {
        if (suppressClick) {
          suppressClick = false;
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        var option = closestOption(event.target);
        if (option !== null) {
          if (visible) cancel();
          scheduleAutoSubmit(option);
        }
      }

      function onEscape(event) {
        if (event.key !== "Escape" || !visible) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        cancel();
      }

      function onViewportChange() {
        if (visible && tipMode === "floating") cancel();
        scheduleNavigator();
      }

      function navLabels() {
        var raw = cfg.language !== "auto" ? cfg.language : "";
        if (!raw) {
          try {
            raw = document.documentElement.getAttribute("lang") || "";
          } catch (error) {
            raw = "";
          }
        }
        var norm = normalizeLanguage(raw);
        if (norm === "zh") return { prev: "\u4e0a\u4e00\u9898", next: "\u4e0b\u4e00\u9898" };
        if (norm === "ja") return { prev: "\u524d\u306e\u8cea\u554f", next: "\u6b21\u306e\u8cea\u554f" };
        if (norm === "ko") return { prev: "\uc774\uc804 \uc9c8\ubb38", next: "\ub2e4\uc74c \uc9c8\ubb38" };
        return { prev: "Previous question", next: "Next question" };
      }

      function ensureNav() {
        if (nav !== null) return nav;
        var el = document.createElement("div");
        el.className = "dsh-tq-nav";
        el.setAttribute("role", "group");
        el.hidden = true;
        var prev = document.createElement("button");
        prev.type = "button";
        prev.className = "dsh-tq-nav__prev";
        prev.textContent = "\u2039";
        var label = document.createElement("span");
        label.className = "dsh-tq-nav__label";
        var next = document.createElement("button");
        next.type = "button";
        next.className = "dsh-tq-nav__next";
        next.textContent = "\u203a";
        el.appendChild(prev);
        el.appendChild(label);
        el.appendChild(next);
        (document.body || document.documentElement).appendChild(el);
        prev.addEventListener("click", function (event) {
          event.preventDefault();
          event.stopPropagation();
          var card = visibleQuestionCard();
          if (card !== null) stepQuestion(card, -1);
          scheduleNavigator();
        });
        next.addEventListener("click", function (event) {
          event.preventDefault();
          event.stopPropagation();
          var card = visibleQuestionCard();
          if (card !== null) stepQuestion(card, 1);
          scheduleNavigator();
        });
        nav = { el: el, prev: prev, next: next, label: label };
        disposers.push(function () {
          if (el.parentNode !== null) el.parentNode.removeChild(el);
        });
        return nav;
      }

      function checkHooks(card) {
        if (checkedCards !== null) {
          if (checkedCards.has(card)) return;
          checkedCards.add(card);
        }
        try {
          if (card.querySelector('[class*="_optionLabel"]') === null) {
            diag("warn", "optionLabel hook missing; the DSH question card DOM may have changed", VERSION);
          }
          if (card.querySelector('[class*="_customRow"]') === null) {
            diag("info", "customRow hook missing", VERSION);
          }
        } catch (error) {
          diag("warn", "compatibility probe failed", String(error));
        }
      }

      function updateNavigator() {
        navTimer = 0;
        if (disposed) return;
        var ui = ensureNav();
        if (!cfg.navigator) {
          ui.el.hidden = true;
          return;
        }
        var card = visibleQuestionCard();
        if (card === null) {
          ui.el.hidden = true;
          return;
        }
        var buttons = pagerButtonsOf(card);
        if (buttons.length === 0) {
          ui.el.hidden = true;
          return;
        }
        var progress = card.querySelector('[class*="_progress"]');
        var text = progress === null ? "" : String(progress.textContent || "").replace(/\s+/g, " ").trim();
        var match = /(\d+)\s*\/\s*(\d+)/.exec(text);
        if (match === null || Number(match[2]) <= 1) {
          ui.el.hidden = true;
          return;
        }
        var labels = navLabels();
        ui.prev.setAttribute("aria-label", labels.prev);
        ui.next.setAttribute("aria-label", labels.next);
        ui.label.textContent = text;
        ui.prev.disabled = buttons[0].disabled;
        ui.next.disabled = buttons[buttons.length - 1].disabled;
        ui.el.hidden = false;
        var rect = card.getBoundingClientRect();
        var width = ui.el.offsetWidth || 150;
        var left = Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8);
        var top = rect.top - 46;
        if (top < 8) top = rect.top + 12;
        ui.el.style.left = Math.round(left) + "px";
        ui.el.style.top = Math.round(top) + "px";
        checkHooks(card);
      }

      function scheduleNavigator() {
        if (disposed || navTimer !== 0) return;
        navTimer = window.setTimeout(updateNavigator, 150);
      }

      document.addEventListener("mouseover", onMouseOver, true);
      document.addEventListener("mouseout", onMouseOut, true);
      document.addEventListener("focusin", onFocusIn, true);
      document.addEventListener("focusout", onFocusOut, true);
      document.addEventListener("touchstart", onTouchStart, { capture: true, passive: false });
      document.addEventListener("touchmove", onTouchMove, { capture: true, passive: true });
      document.addEventListener("touchend", onTouchEnd, { capture: true, passive: true });
      document.addEventListener("click", onClick, true);
      document.addEventListener("keydown", onEscape, true);
      document.addEventListener("scroll", onViewportChange, true);
      window.addEventListener("resize", onViewportChange, true);

      var bodyObserver = null;
      if (typeof MutationObserver === "function") {
        bodyObserver = new MutationObserver(scheduleNavigator);
        bodyObserver.observe(document.body || document.documentElement, { childList: true, subtree: true });
      }

      disposers.push(installKeyboard());
      disposers.push(function () {
        if (bodyObserver !== null) bodyObserver.disconnect();
        document.removeEventListener("mouseover", onMouseOver, true);
        document.removeEventListener("mouseout", onMouseOut, true);
        document.removeEventListener("focusin", onFocusIn, true);
        document.removeEventListener("focusout", onFocusOut, true);
        document.removeEventListener("touchstart", onTouchStart, true);
        document.removeEventListener("touchmove", onTouchMove, true);
        document.removeEventListener("touchend", onTouchEnd, true);
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("keydown", onEscape, true);
        document.removeEventListener("scroll", onViewportChange, true);
        window.removeEventListener("resize", onViewportChange, true);
        if (navTimer !== 0) window.clearTimeout(navTimer);
        clearLongPress();
      });

      function configure(patch) {
        cfg = saveConfig(patch);
        applyConfig(cfg);
        syncPrefix();
        scheduleNavigator();
        return cfg;
      }

      function resetConfig() {
        try {
          window.localStorage.removeItem(CONFIG_KEY);
        } catch (error) {
          /* ignore */
        }
        cfg = readConfig();
        applyConfig(cfg);
        syncPrefix();
        scheduleNavigator();
        return cfg;
      }

      var api = {
        version: VERSION,
        getConfig: function () {
          return cfg;
        },
        configure: configure,
        reset: resetConfig,
        diag: function () {
          return (window[DIAG_WINDOW] || []).slice();
        }
      };
      try {
        window.dshQuestion = api;
      } catch (error) {
        /* ignore */
      }

      function dispose() {
        if (disposed) return;
        disposed = true;
        cancel();
        cancelAutoSubmit();
        for (var i = disposers.length - 1; i >= 0; i -= 1) {
          try {
            disposers[i]();
          } catch (error) {
            /* keep releasing the rest */
          }
        }
        disposers.length = 0;
        try {
          if (window.dshQuestion === api) delete window.dshQuestion;
        } catch (error) {
          /* ignore */
        }
        if (window[GLOBAL_KEY] && window[GLOBAL_KEY].dispose === dispose) delete window[GLOBAL_KEY];
      }

      if (ctx && typeof ctx.effect === "function") {
        try {
          ctx.effect(function () {
            return dispose;
          }, "dsh-question: question card enhancement");
        } catch (error) {
          /* older client runners: the window guard still keeps HMR idempotent */
        }
      }
      window[GLOBAL_KEY] = { dispose: dispose };
      scheduleNavigator();
    }


    /** Whether a node is a text-entry surface where plain keys must stay untouched. */
    function isTypingTarget(node) {
      var el = node && node.nodeType === 3 ? node.parentElement : node;
      if (!el || typeof el.closest !== "function") return false;
      return el.closest("input, textarea, select, [contenteditable=\"true\"], [contenteditable=\"\"]") !== null;
    }

    /** The visible question card, or null when none is mounted. */
    function visibleQuestionCard() {
      var cards = document.querySelectorAll("[data-question-key]");
      for (var i = 0; i < cards.length; i += 1) {
        var card = cards[i];
        if (card.isConnected && card.getClientRects().length > 0) return card;
      }
      return null;
    }

    /** Option buttons in display order (single-select radios or multi-select checkboxes). */
    function optionButtonsOf(card) {
      return card.querySelectorAll('button[role="radio"], button[role="checkbox"]');
    }

    /** Pager buttons in order: [previous, next]; empty when the batch has one question. */
    function pagerButtonsOf(card) {
      var pager = card.querySelector('[class*="_pager"]');
      if (pager === null) return [];
      return pager.querySelectorAll("button");
    }

    /** Current question position from the footer progress label; 1 / 1 when absent. */
    function questionProgressOf(card) {
      var progress = card.querySelector('[class*="_progress"]');
      var text = progress === null ? "" : String(progress.textContent || "");
      var match = /(\d+)\s*\/\s*(\d+)/.exec(text);
      if (match === null) return { index: 1, total: 1 };
      return { index: Number(match[1]), total: Number(match[2]) };
    }

    /** Move one question backward (-1) or forward (1) through the card's own pager. */
    function stepQuestion(card, delta) {
      var buttons = pagerButtonsOf(card);
      if (buttons.length === 0) return false;
      var button = delta < 0 ? buttons[0] : buttons[buttons.length - 1];
      if (button.disabled) return false;
      button.click();
      return true;
    }

    /** The primary footer action (submit / next). Last button inside the action group. */
    function primaryActionOf(card) {
      var group = card.querySelector('[class*="_footerActions"]');
      if (group === null) return null;
      var buttons = group.querySelectorAll("button");
      return buttons.length === 0 ? null : buttons[buttons.length - 1];
    }

    /** The collapse control: the header icon button carrying aria-expanded. */
    function collapseControlOf(card) {
      var header = card.querySelector("header");
      if (header === null) return null;
      var buttons = header.querySelectorAll("button");
      for (var i = 0; i < buttons.length; i += 1) {
        if (buttons[i].hasAttribute("aria-expanded")) return buttons[i];
      }
      return null;
    }

    /** Select the nth option by clicking it, so every native side effect stays intact. */
    function clickOption(card, index) {
      var options = optionButtonsOf(card);
      if (index < 0 || index >= options.length) return false;
      var button = options[index];
      if (button.disabled) return false;
      button.click();
      return true;
    }

    /**
     * Keyboard shortcuts for the open question card: 1-9 pick an option, Enter runs
     * the primary footer action, Escape collapses the card (never cancels a question).
     * Text entry surfaces are left completely alone, so typing a digit or Enter into
     * the custom answer behaves natively.
     */
    function installKeyboard() {
      function onKeyDown(event) {
        if (event.defaultPrevented || event.isComposing) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (isTypingTarget(event.target)) return;
        var card = visibleQuestionCard();
        if (card === null) return;
        var key = event.key;
        if (key !== null && key.length === 1 && key >= "1" && key <= "9") {
          if (clickOption(card, key.charCodeAt(0) - 49)) {
            event.preventDefault();
            event.stopPropagation();
          }
          return;
        }
        if (key === "ArrowLeft" || key === "PageUp") {
          if (stepQuestion(card, -1)) {
            event.preventDefault();
            event.stopPropagation();
          }
          return;
        }
        if (key === "ArrowRight" || key === "PageDown") {
          if (stepQuestion(card, 1)) {
            event.preventDefault();
            event.stopPropagation();
          }
          return;
        }
        if (key === "Enter") {
          var action = primaryActionOf(card);
          if (action === null || action.disabled) return;
          event.preventDefault();
          event.stopPropagation();
          action.click();
          return;
        }
        if (key === "Escape") {
          var collapse = collapseControlOf(card);
          if (collapse === null || collapse.disabled) return;
          event.preventDefault();
          event.stopPropagation();
          collapse.click();
        }
      }
      document.addEventListener("keydown", onKeyDown, true);
      return function () {
        document.removeEventListener("keydown", onKeyDown, true);
      };
    }

    module.exports = { name: "question", inject: [], apply: apply };
    return module.exports;
  },
});
