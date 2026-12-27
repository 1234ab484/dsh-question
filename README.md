# dsh-question

> [!WARNING]
> **维护状态提示**：DSH 官方至少自 **0.2.1-rc.3** 起，提问卡片就已原生支持「推荐项默认选中」「多题中单选选中后自动跳下一题」「在『其他』中输入后回车继续」等能力，**0.3.x 又加入了说明内联展开**。本插件只补充这些之外的体验（紧凑展示、悬停/触屏详情、键盘快捷键、多题导航浮层、末题单选选中即提交等），**可能停止维护**。如果官方卡片的交互已经满足需求，可以直接使用原生卡片，无需安装本插件。

[![npm](https://img.shields.io/npm/v/dsh-question?color=4f7cff)](https://www.npmjs.com/package/dsh-question)
[![downloads](https://img.shields.io/npm/dm/dsh-question?color=4f7cff)](https://www.npmjs.com/package/dsh-question)
[![license](https://img.shields.io/badge/license-MIT-4f7cff)](LICENSE)
[![ci](https://github.com/1234ab484/dsh-question/actions/workflows/ci.yml/badge.svg)](https://github.com/1234ab484/dsh-question/actions/workflows/ci.yml)

[中文](README.md) | [English](README.en.md)

给 DeepSeek Harness 的提问卡片加一层「更好回答」的界面：**选项只显示重点，完整说明悬停或点按展开，「其他」直接写，多题可以来回切。**

![演示](https://raw.githubusercontent.com/1234ab484/dsh-question/main/docs/demo.gif)

## 功能

- **重点优先**：选项行只保留 label（最多两行，自动省略），长说明收进浮层，不再把卡片撑成小作文。
- **悬停 / 点按看详情**：鼠标悬停、键盘聚焦即出浮层；触屏点行尾 ⓘ 或长按选项，改为底部详情卡。
- **「其他」直接写**：替掉铅笔图标，留一行输入，前缀跟随界面语言。
- **键盘全程可用**：`1`–`9` 选择、`Enter` 提交、`←`/`→`/`PageUp`/`PageDown` 切题、`Esc` 收起。
- **单选圆钮 / 多选方框**：单选 26px 圆形控件，多选保留原生方框。
- **多题导航**：一批多题时，卡片右上角出现「‹ 2 / 3 ›」浮层，可以直接点着切题。
- **单选自动提交**：唯一或最后一个单选题，选中选项后自动触发卡片主按钮（提交）；非末题由 DSH 原生进入下一题，多选题不会自动提交。可用 `autoSubmitSingle` 关闭。
- **多语言**：中文、英文、日语、韩语、繁体中文前缀自动跟随 `<html lang>`，无需改配置。
- **可配置**：省略行数、浮层延迟/宽度、是否保留序号、动效、语言、触屏详情、导航浮层、单选自动提交，共 9 项。
- **无障碍**：浮层 `role="tooltip"` + `aria-describedby`、键盘可达、尊重 `prefers-reduced-motion`。
- **不侵入 React 树**：只做样式 + 事件委托，选择、翻页、重渲染都不会冲掉增强；DSH 升级导致 DOM 变化时会记诊断日志，并退化为原生卡片。

## 截图

| 重点选项 | 悬停详情 | 多选 |
| --- | --- | --- |
| ![选项](https://raw.githubusercontent.com/1234ab484/dsh-question/main/docs/card.png) | ![悬停](https://raw.githubusercontent.com/1234ab484/dsh-question/main/docs/hover.png) | ![多选](https://raw.githubusercontent.com/1234ab484/dsh-question/main/docs/multi.png) |

## 环境要求

- DeepSeek Harness `0.2.x` / `0.3.x` / `0.4.x`（已在 `0.2.1-rc.3`、`0.2.2-rc.3`、`0.3.0-rc.2`、`0.3.0-rc.4`、`0.4.0-rc.1` 上核对 DOM）
- 安装插件需要 Node.js `>= 20`

## 安装

```bash
dsh plugin --profile <profile> add dsh-question
```

也可以直接从 GitHub 安装，或在本地开发时 link：

```bash
dsh plugin --profile <profile> add github:1234ab484/dsh-question
# 本地开发
dsh plugin --profile <profile> add link:/path/to/dsh-question
```

> 插件通过 `cordis.patch.yml` 向 profile 插入 loader 条目，安装后重启 DSH 生效。

## 配置

9 个配置项都有默认值，**不配置即可用**：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `ellipsisLines` | `2` | 选项 label 最多显示几行（1–5） |
| `tooltipDelayMs` | `160` | 悬停多久出现浮层（0–1500ms） |
| `tooltipMaxWidth` | `392` | 浮层最大宽度（240–720px） |
| `keepNumbers` | `false` | 保留「其他」行原来的序号图标 |
| `motion` | `true` | 是否启用过渡动效（系统减少动效时自动关闭） |
| `language` | `"auto"` | `auto` / `zh` / `en` / `ja` / `ko` |
| `touchDetails` | `true` | 触屏长按 / 点 ⓘ 打开底部详情 |
| `navigator` | `true` | 多题时显示右上角切题浮层 |
| `autoSubmitSingle` | `true` | 最后/唯一单选题选中后自动提交 |

三种配置方式：

```js
// 1. 运行时修改，立即生效并写入 localStorage
window.dshQuestion.configure({ ellipsisLines: 3, language: "ja" });
window.dshQuestion.getConfig();   // 查看当前配置
window.dshQuestion.reset();       // 恢复默认
```

```js
// 2. 启动前注入（只影响本次页面，不落盘）
window.__DSH_QUESTION_CONFIG__ = { navigator: false, tooltipDelayMs: 0 };
```

```js
// 3. 直接写 localStorage（刷新后生效）
localStorage.setItem("dsh-question:config", JSON.stringify({ motion: false }));
```

## 语言

「其他」前缀跟随 DSH 的界面语言，不需要手动切换：

| 界面语言 | 前缀 |
| --- | --- |
| 中文 / 繁体中文 | `其他：` |
| English | `Other: ` |
| 日本語 | `その他：` |
| 한국어 | `기타：` |

其他语言回退为英文。需要强制指定时，把 `language` 设为对应值即可。

## 键盘

| 按键 | 作用 |
| --- | --- |
| `1`–`9` | 选择 / 取消对应选项 |
| `Enter` | 触发主按钮（提交） |
| `←` `→` `PageUp` `PageDown` | 切换多个问题 |
| `Esc` | 先关详情浮层，再收起卡片 |

在输入框、文本域、可编辑区域里不会拦截按键，带 `Ctrl`/`Alt`/`Cmd` 的组合键也不会被吃掉。

## 触屏

- 点选项行**最右侧 ⓘ**：打开底部详情卡，不会选中该选项；
- **长按选项 450ms**：同样打开详情，也不会误触选择；
- 点其他位置、按 `Esc` 或再次点选项即可关闭；
- 把 `touchDetails` 设为 `false` 可完全关闭这套行为。

## 无障碍

- 浮层是 `role="tooltip"`，打开时给对应选项加 `aria-describedby`，关闭时移除；
- 键盘 `Tab` 聚焦选项即可看到详情，不依赖鼠标；
- `prefers-reduced-motion: reduce` 时自动关闭过渡；
- 前缀、按钮文字、导航按钮都带语言对应的 `aria-label`。

## 兼容性与诊断

插件依赖 DSH 问题卡片的 DOM 钩子（`data-question-key`、`optionLabel`、`customRow` 等）。DSH 升级后可以跑一次兼容检查：

```bash
npm run check:dsh
# 或指定 asar 路径
node scripts/check-dsh-compat.cjs "/path/to/app.asar"
```

如果钩子缺失，插件不会改坏卡片，只会打一条诊断并退回原生样式：

```js
window.dshQuestion.diag();                       // 本次会话的诊断
localStorage.getItem("dsh-question:diag");       // 最近 80 条
```

## 开发

```bash
npm run build   # src/* -> lib/client.js（CSS 内联）
npm run check   # 语法检查
npm test        # 契约测试、配置/触屏/导航/A11y 断言、体积预算
```

- 源码按顺序拼接到 `src/05-config.js`、`10-helpers.js`、`20-tooltip.js`、`30-mount.js`、`40-keys.js`，CSS 在 `lib/dsh-question.css`；
- `dev/preview.html` 是独立的卡片预览页，不依赖 DSH 即可调样式；
- 提交前请一并提交重新生成的 `lib/client.js`。

## 已知限制

- 增强层基于 DSH 现有 DOM；如果 DSH 大改卡片结构，只会退回原生卡片，不会破坏功能；
- 触屏详情需要点行尾或长按，不支持「悬停」本身；
- 不改变 DSH 的提交与校验逻辑，只改呈现与输入体验。

## 贡献 / 更新日志

见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [CHANGELOG.md](CHANGELOG.md)。问题反馈请附上 `window.dshQuestion.diag()` 的输出。

## License

[MIT](LICENSE) © 2026 1234ab484
