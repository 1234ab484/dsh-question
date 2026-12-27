// Static contract tests for the shipped bundle. No browser needed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const bundle = fs.readFileSync(path.join(root, "lib/client.js"), "utf8");
const css = fs.readFileSync(path.join(root, "lib/dsh-question.css"), "utf8");
const patch = fs.readFileSync(path.join(root, "cordis.patch.yml"), "utf8");
const hooks = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/dsh-hooks.json"), "utf8"));

test("package declares a web client half and a bundle patch", () => {
  assert.equal(pkg.type, "module");
  assert.equal(pkg.dsh.client.platform, "web");
  assert.equal(pkg.dsh.bundle.patch, "./cordis.patch.yml");
  assert.equal(pkg.exports["./client"], "./lib/client.js");
});

test("bundle registers the CJS factory under the package name", () => {
  assert.match(bundle, /window\.__ModuleLoader__\.load\(/);
  assert.ok(bundle.includes('id: "' + pkg.name + '"'), "module id must equal the package name");
  assert.match(bundle, /module\.exports = \{ name: "[^"]+", inject: \[[^\]]*\], apply: apply \};/);
  assert.ok(bundle.includes(JSON.stringify(pkg.version)), "bundle embeds the package version");
});

test("styles keep the question-card scope and the hover tooltip", () => {
  assert.ok(css.includes("[data-question-key]"), "selectors must stay scoped to the question card");
  assert.ok(css.includes("border-radius: 50%"), "single-select control must stay circular");
  assert.ok(css.includes("--dsh-tq-lines"), "line clamp is configurable");
  assert.ok(css.includes(".dsh-tq-tip"), "tooltip styles are part of the bundle");
  assert.ok(css.includes("data-mode=\"sheet\""), "touch sheet styles exist");
  assert.ok(css.includes(".dsh-tq-nav"), "multi-question navigator styles exist");
  assert.ok(css.includes("\u5176\u4ed6") || css.includes("其他"), "custom row renders the 其他 prefix");
});

test("client half keeps the documented keyboard shortcuts", () => {
  assert.ok(bundle.includes('"keydown"'), "keyboard listener present");
  assert.ok(bundle.includes("clickOption"), "digit shortcuts click options");
  assert.ok(bundle.includes("primaryActionOf"), "Enter triggers the primary footer action");
  assert.ok(bundle.includes("collapseControlOf"), "Escape collapses the card");
  assert.ok(bundle.includes("stepQuestion"), "arrow keys switch between questions");
  assert.ok(css.includes('class*="_pager"'), "pager buttons are styled");
});

test("language prefix covers zh / en / ja / ko and follows the interface language", () => {
  assert.ok(bundle.includes("otherPrefix"), "locale detection present");
  assert.ok(bundle.includes('"Other: "'), "English prefix present");
  assert.ok(bundle.includes("\u305d\u306e\u4ed6"), "Japanese prefix present");
  assert.ok(bundle.includes("\uae30\ud0c0"), "Korean prefix present");
  assert.ok(bundle.includes("--dsh-question-other-prefix"), "CSS variable wired");
  assert.ok(css.includes("var(--dsh-question-other-prefix"), "custom-row prefix uses the variable");
});

test("configuration and diagnostics API is shipped", () => {
  assert.ok(bundle.includes("dshQuestion"), "window.dshQuestion facade present");
  assert.ok(bundle.includes("__DSH_QUESTION_DIAG__"), "diagnostics sink present");
  assert.ok(bundle.includes("dsh-question:config"), "config storage key present");
  assert.ok(bundle.includes("data-dsh-tq-keep-numbers"), "keepNumbers switch wired");
  assert.ok(bundle.includes("data-dsh-tq-motion"), "motion switch wired");
});

test("touch details and accessibility hooks are shipped", () => {
  assert.ok(bundle.includes('"touchstart"'), "touch listener present");
  assert.ok(bundle.includes("aria-describedby"), "tooltip is linked to the option");
  assert.ok(bundle.includes("aria-hidden"), "tooltip is hidden from assistive tech when closed");
  assert.ok(bundle.includes("prefers-reduced-motion"), "reduced motion respected");
  assert.ok(bundle.includes("dsh-tq-nav"), "navigator element present");
});

test("DSH 0.3 option rows hide the native expand toggle and preserve native aria-describedby", () => {
  assert.ok(
    css.includes('[data-question-key] [class*="_optionRow"] [class*="_descriptionToggle"]'),
    "native description expand button is hidden inside option rows"
  );
  assert.ok(bundle.includes('[data-option-description]'), "description is located by its semantic data hook");
  assert.ok(
    bundle.includes('describedPrev = button.getAttribute("aria-describedby")'),
    "the native aria-describedby is captured before the tooltip overrides it"
  );
  assert.ok(
    bundle.includes('describedButton.setAttribute("aria-describedby", describedPrev)'),
    "the native aria-describedby is restored when the tooltip hides"
  );
});

test("final single-select answers can auto-submit and the switch is configurable", () => {
  assert.ok(bundle.includes("autoSubmitSingle"), "autoSubmitSingle config is shipped");
  assert.ok(bundle.includes("scheduleAutoSubmit"), "radio click schedules the follow-up submit");
  assert.ok(bundle.includes('button[role="radio"][aria-checked="true"]'), "an actual checked radio is required");
  assert.ok(bundle.includes("auto-submit single-select"), "diagnostic entry for auto-submit");
});

test("manifest declares the DSH ranges this release was checked against", () => {
  assert.match(pkg.engines.dsh || "", /\^0\.3\.0-rc\.2/);
  assert.match(pkg.engines.dsh || "", /\^0\.2\.2-rc\.3/);
  assert.match(pkg.engines.dsh || "", /\^0\.4\.0-rc\.1/);
});

test("every DSH DOM hook the plugin relies on is still referenced", () => {
  for (const [version, tokens] of Object.entries(hooks.versions)) {
    for (const token of tokens) {
      const needle = token.startsWith("wnLwla_") ? "_" + token.slice("wnLwla_".length) : token;
      assert.ok(
        css.includes(needle) || bundle.includes(needle),
        "missing DOM hook " + token + " (fixture " + version + ")"
      );
    }
  }
});

test("bundle stays inside the size budget", () => {
  const bundleBytes = Buffer.byteLength(bundle);
  const cssBytes = Buffer.byteLength(css);
  assert.ok(bundleBytes < 60 * 1024, "client.js " + bundleBytes + " bytes exceeds 60 KB");
  assert.ok(cssBytes < 12 * 1024, "dsh-question.css " + cssBytes + " bytes exceeds 12 KB");
});

test("bundle patch inserts the loader entry", () => {
  assert.match(patch, /- insert:/);
  assert.ok(patch.includes("name: " + pkg.name));
});
