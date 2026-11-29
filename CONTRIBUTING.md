# 贡献指南 / Contributing

感谢你愿意改进 `dsh-question`。本文档保持简短，提交前请通读一遍。

Thanks for helping improve `dsh-question`. This guide is intentionally short — please read it before opening a pull request.

## 本地开发 / Local development

环境要求：Node.js ≥ 20。项目零运行时依赖，测试使用 Node 内置的 `node:test`。

```bash
npm install
npm run build   # src/*.js + lib/dsh-question.css -> lib/client.js
npm run check   # node --check lib/client.js lib/index.js
npm test        # node:test 静态契约测试
```

想在浏览器里脱离 DSH 预览卡片 DOM，直接用浏览器打开 `dev/preview.html`（悬停选项可查看浮层）。

Requirements: Node.js ≥ 20. There are no runtime dependencies and tests use the built-in `node:test` runner. Open `dev/preview.html` directly in a browser for a standalone preview.

## 提交前 / Before you commit

- 运行 `npm run build`、`npm run check`、`npm test`，三者都必须通过。
- `lib/client.js` 是 `scripts/build.cjs` 的生成产物，但**必须提交**：只改 `src/` 而不更新 bundle，安装后的插件行为不会变化。
- `lib/client.js` 不要手改；修改 `src/` 或 `lib/dsh-question.css` 后重新构建即可。
- 一个提交只做一件事，提交信息遵循 Conventional Commits（见下文）。

Run `npm run build`, `npm run check` and `npm test` before pushing. `lib/client.js` is generated but tracked — always commit the regenerated bundle together with the `src/` change. Never edit `lib/client.js` by hand.

## 代码结构 / Code layout

| 源文件 | 职责 |
| --- | --- |
| `src/10-helpers.js` | DOM 辅助函数与界面语言判断 |
| `src/20-tooltip.js` | 浮层元素、样式注入 |
| `src/30-mount.js` | `apply()`：事件监听、语言同步、幂等销毁 |
| `src/40-keys.js` | 键盘快捷键 |
| `lib/dsh-question.css` | 卡片作用域内的样式 |
| `scripts/build.cjs` | 按顺序拼接上述片段，生成 `lib/client.js` |

构建是纯字符串拼接：`src/10-helpers.js` → `20-tooltip.js` → `30-mount.js` → `40-keys.js`，CSS 通过占位符注入 helpers。改动跨文件时，注意片段之间的调用顺序。

The build concatenates the source fragments in order into the single CJS factory bundle `lib/client.js`. Keep fragment boundaries and cross-fragment call order in mind.

## PR 规范 / Pull requests

- 使用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：`feat:`、`fix:`、`docs:`、`refactor:`、`test:`、`perf:`、`build:`、`ci:`、`chore:`。例如 `feat: add configurable tooltip delay`。
- 一个 PR 只解决一个问题；关联对应 issue（如 `Closes #12`），并填写 PR 模板。
- UI 改动请附修改前/后的截图或短录屏。
- 保持零运行时依赖；新增依赖需要在 PR 中说明理由。
- 维护者可能会在 review 中要求补充测试或文档。

Use Conventional Commits, keep each PR focused, link the related issue, fill in the PR template, and include before/after screenshots for UI changes. Keep the package free of runtime dependencies.

## Issue 规范 / Issues

- 先搜索已有 issue，避免重复。
- 缺陷请使用 Bug report 模板，附 DSH 版本、系统/浏览器、最小复现步骤、期望与实际结果，以及 `window.__DSH_QUESTION_DIAG__` 或 `localStorage` 中的 `dsh-question:diag` 诊断信息。
- 功能请求请使用 Feature request 模板，重点说明真实使用场景，而不只是实现方式。
- 一般性提问和想法请走 [Discussions](https://github.com/1234ab484/dsh-question/discussions)。

Search existing issues first, use the issue templates, and describe the real scenario behind a feature request.

## 行为准则 / Code of Conduct

参与本项目即表示同意保持尊重、友善、就事论事；骚扰与人身攻击不被接受。

Be respectful and constructive. Harassment and personal attacks are not welcome.
