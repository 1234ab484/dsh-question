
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
