# dsh-question

> [!WARNING]
> **Maintenance notice**: At least since **DSH 0.2.1-rc.3**, the official question card has natively supported recommended-option preselection, single-select auto-advance between questions, and Enter-to-continue in "Other"; **0.3.x also added inline description expansion**. This plugin only adds extras on top (compact presentation, hover/touch details, keyboard shortcuts, a multi-question navigator, and final single-select auto-submit), and it **may be discontinued**. If the native card already fits your workflow, you can use it without this plugin.

[![npm](https://img.shields.io/npm/v/dsh-question?color=4f7cff)](https://www.npmjs.com/package/dsh-question)
[![downloads](https://img.shields.io/npm/dm/dsh-question?color=4f7cff)](https://www.npmjs.com/package/dsh-question)
[![license](https://img.shields.io/badge/license-MIT-4f7cff)](LICENSE)
[![ci](https://github.com/1234ab484/dsh-question/actions/workflows/ci.yml/badge.svg)](https://github.com/1234ab484/dsh-question/actions/workflows/ci.yml)

[中文](README.md) | [English](README.en.md)

A "questions you can actually answer" layer for DeepSeek Harness: **options show only the key point, the full description expands on hover or tap, "Other" is a plain input, and multi-question cards can be flipped through.**

![demo](https://raw.githubusercontent.com/1234ab484/dsh-question/main/docs/demo.gif)

## Features

- **Key point first**: option rows keep the label only (2 lines max, auto-ellipsis); long descriptions move into a popover.
- **Hover or tap for details**: hover and keyboard focus show a tooltip; on touch, tap the trailing ⓘ or long-press an option for a bottom sheet.
- **Write "Other" directly**: no pencil icon, just an input row; the prefix follows the UI language.
- **Full keyboard support**: `1`–`9` select, `Enter` submits, `←`/`→`/`PageUp`/`PageDown` switch questions, `Esc` closes.
- **Circular radios, native checkboxes**: 26px round control for single-select, native squares for multi-select.
- **Multi-question navigator**: a `‹ 2 / 3 ›` pill at the card's top-right corner for multi-question batches.
- **Single-select auto-submit**: for the only/last single-select question, choosing an option triggers the card's primary action (Submit). Non-final single-select questions advance via DSH natively; multi-select stays open. Disable with `autoSubmitSingle`.
- **i18n**: zh / en / ja / ko / zh-Hant prefixes follow `<html lang>` automatically.
- **Configurable**: 9 options for ellipsis lines, tooltip delay/width, numbers, motion, language, touch details, navigator, single-select auto-submit.
- **Accessible**: `role="tooltip"` + `aria-describedby`, keyboard reachable, honors `prefers-reduced-motion`.
- **Non-invasive**: CSS + event delegation only; nothing is inserted into the React tree, so selection, paging, and re-renders keep working. If DSH changes its DOM, the plugin logs a diagnostic and degrades to the native card.

## Screenshots

| Key-point options | Hover details | Multi-select |
| --- | --- | --- |
| ![options](https://raw.githubusercontent.com/1234ab484/dsh-question/main/docs/card.png) | ![hover](https://raw.githubusercontent.com/1234ab484/dsh-question/main/docs/hover.png) | ![multi](https://raw.githubusercontent.com/1234ab484/dsh-question/main/docs/multi.png) |

## Requirements

- DeepSeek Harness `0.2.x` / `0.3.x` / `0.4.x` (DOM verified on `0.2.1-rc.3`, `0.2.2-rc.3`, `0.3.0-rc.2`, `0.3.0-rc.4`, and `0.4.0-rc.1`)
- Node.js `>= 20` for installing the plugin

## Install

```bash
dsh plugin --profile <profile> add dsh-question
```

From GitHub, or linked locally while developing:

```bash
dsh plugin --profile <profile> add github:1234ab484/dsh-question
# local development
dsh plugin --profile <profile> add link:/path/to/dsh-question
```

> The plugin inserts a loader entry through `cordis.patch.yml`; restart DSH after installing.

## Configuration

All 9 options have defaults — **zero config works**:

| Option | Default | Description |
| --- | --- | --- |
| `ellipsisLines` | `2` | Max lines for an option label (1–5) |
| `tooltipDelayMs` | `160` | Hover delay before the popover (0–1500ms) |
| `tooltipMaxWidth` | `392` | Max popover width (240–720px) |
| `keepNumbers` | `false` | Keep the original number icon on the "Other" row |
| `motion` | `true` | Enable transitions (auto-off with reduced motion) |
| `language` | `"auto"` | `auto` / `zh` / `en` / `ja` / `ko` |
| `touchDetails` | `true` | Long-press / ⓘ opens the bottom sheet on touch |
| `navigator` | `true` | Show the multi-question navigator |
| `autoSubmitSingle` | `true` | Submit after choosing the only/last single-select option |

Three ways to configure:

```js
// 1. At runtime — applies immediately and persists to localStorage
window.dshQuestion.configure({ ellipsisLines: 3, language: "ja" });
window.dshQuestion.getConfig();
window.dshQuestion.reset();
```

```js
// 2. Before the plugin loads — this page only
window.__DSH_QUESTION_CONFIG__ = { navigator: false, tooltipDelayMs: 0 };
```

```js
// 3. Directly in localStorage — takes effect after reload
localStorage.setItem("dsh-question:config", JSON.stringify({ motion: false }));
```

## Languages

The "Other" prefix follows the DSH interface language:

| Interface language | Prefix |
| --- | --- |
| Chinese / Traditional Chinese | `其他：` |
| English | `Other: ` |
| Japanese | `その他：` |
| Korean | `기타：` |

Other languages fall back to English. Set `language` to force one.

## Keyboard

| Key | Action |
| --- | --- |
| `1`–`9` | Select / toggle the matching option |
| `Enter` | Trigger the primary footer action (submit) |
| `←` `→` `PageUp` `PageDown` | Switch between questions |
| `Esc` | Close the details popover first, then collapse the card |

Keys are not intercepted inside inputs, textareas, or contenteditable areas, nor when Ctrl/Alt/Cmd is held.

## Touch

- Tap the **trailing ⓘ** on an option row: opens the bottom sheet without selecting;
- **Long-press an option for 450ms**: same sheet, no accidental selection;
- Tap elsewhere, press `Esc`, or tap the option again to close;
- Set `touchDetails: false` to disable this behavior entirely.

## Accessibility

- The popover is `role="tooltip"`; the option gets `aria-describedby` while it is open;
- Focusing an option with `Tab` shows the details — no mouse required;
- Transitions are disabled under `prefers-reduced-motion: reduce`;
- Prefixes, buttons, and navigator controls carry localized `aria-label`s.

## Compatibility and diagnostics

The plugin relies on DSH question-card DOM hooks (`data-question-key`, `optionLabel`, `customRow`, …). After a DSH upgrade, run:

```bash
npm run check:dsh
# or point it at a specific asar
node scripts/check-dsh-compat.cjs "/path/to/app.asar"
```

If a hook is missing, the plugin never breaks the card — it logs a diagnostic and falls back to native styling:

```js
window.dshQuestion.diag();                     // current session
localStorage.getItem("dsh-question:diag");     // last 80 entries
```

## Development

```bash
npm run build   # src/* -> lib/client.js (CSS inlined)
npm run check   # syntax check
npm test        # contract, config/touch/navigator/a11y assertions, size budget
```

- Sources are concatenated in order: `src/05-config.js`, `10-helpers.js`, `20-tooltip.js`, `30-mount.js`, `40-keys.js`; CSS lives in `lib/dsh-question.css`;
- `dev/preview.html` is a standalone card preview (no DSH needed);
- Commit the rebuilt `lib/client.js` together with source changes.

## Limitations

- The enhancement is built on DSH's current DOM; a major card rewrite degrades to the native card rather than breaking;
- Touch details require the trailing ⓘ or a long press — there is no hover on touch;
- Submit/validation logic is untouched; only presentation and input are enhanced.

## Contributing / Changelog

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md). When filing an issue, please include `window.dshQuestion.diag()`.

## License

[MIT](LICENSE) © 2026 1234ab484
