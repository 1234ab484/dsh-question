# 更新日志 / Changelog

本文件记录 `dsh-question` 的所有重要变更，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [0.3.2] - 2026-12-27

### Compatibility
- 适配 DeepSeek Harness `0.4.0-rc.1`：`engines.dsh` 增加 `^0.4.0-rc.1`，修复升级后插件被 `incompatible-version` 拒绝的问题。
- 核对 0.4.0-rc.1 的提问卡片源码与 0.3.0-rc.4 的差异：`QuestionComposer` 仅注释变化，DOM 钩子与交互逻辑不变；本插件不涉及 `ctx.agents`、`std:timer`、client 命令等 0.4 迁移项。
- DOM 兼容检查通过（`0.4.0-rc.1`，11 个钩子）；测试夹具新增 `0.4.0-rc.1`。

## [0.3.1] - 2026-12-18

### Documentation
- 在 README / README.en 的最顶部加入维护状态警告：DSH 至少自 `0.2.1-rc.3` 起已原生支持推荐项默认选中、多题单选自动跳题和「其他」回车继续等；0.3.x 又内置了说明内联展开。本插件只补充额外体验，**可能停止维护**。
- 从插件功能列表中移除 DSH 原生推荐行为的描述，避免把官方能力算作插件卖点。
- 同步更新插件市场条目描述（提示放在最前）。
- 修正 0.3.0 的说明：原生推荐项默认选中至少自 `0.2.1-rc.3` 起即已存在。

## [0.3.0] - 2026-12-18

### Added
- **单选题选中即提交**：唯一或最后一个单选题选中选项后，插件自动点击主按钮（提交）；多题时的非末题仍由 DSH 原生在选择或「其他」回车后跳到下一题。多选题不自动提交，默认推荐项也不会在卡片出现时自动提交。
- **配置项 `autoSubmitSingle`**（默认 `true`）：单题自动提交可关闭；提交时写入诊断日志。
- 浏览器行为校验脚本 `dev/preview-flow.html`（10 项场景）：推荐项预选不触发提交、单选末题点击提交、多题单选自动进入下一题、其他输入回车跳题/提交、多选不自动提交、数字键选择并提交、开关可关闭。
- DSH `0.3.0-rc.4` 兼容性核对（11 个 DOM 钩子）。

### Notes
- 推荐项不是插件生成的：DSH 的 `ask_user_question` 工具要求提问方把推荐选项放第一位并追加 `(Recommended)`；DSH 至少自 `0.2.1-rc.3` 起已把推荐项放入初始草稿。插件保留该状态，不覆盖、也不凭空猜测推荐。
- 多题单选在选中选项后自动跳下一题、在「其他」中输入并回车后跳下一题（末题提交），是 DSH `0.2.1-rc.3` 以来已有的原生行为，插件不会重复跳题。

## [0.2.1] - 2026-12-15

### 适配 DeepSeek Harness 0.3
- **0.3.0-rc.2 问题卡片结构**：选项外面新增了 `optionRow` 容器，并自带一个「展开说明」按钮（`descriptionToggle`）。插件现在会隐藏这个原生按钮——说明仍由悬停/长按浮层展示，避免出现一个点了没反应的控件。
- **保留原生无障碍关联**：0.3 的选项按钮自带 `aria-describedby`；浮窗打开时临时替换，关闭时恢复原值，不再把 DSH 的原生说明关联删掉。
- **读取说明更稳健**：优先使用 `data-option-description` 定位说明元素，0.2 继续回退到原有 class 钩子。
- **版本声明**：`engines.dsh` 覆盖 `0.2.1-rc.3`、`0.2.2-rc.3` 与 `0.3.0-rc.2`；兼容检查脚本和 DOM 夹具加入 0.3 的新钩子（`optionRow`、`descriptionToggle`、`data-option-description`），测试新增 0.3 回归用例。
- 兼容检查：`npm run check:dsh` 对当前安装的 DSH `0.3.0-rc.2` 返回 OK（11 个钩子）。

## [0.2.0] - 2026-11-30

### Added 新增

- **可配置项**：新增 `ellipsisLines`、`tooltipDelayMs`、`tooltipMaxWidth`、`keepNumbers`、`motion`、`language`、`touchDetails`、`navigator` 配置，可按需覆盖默认行为。
- **触屏详情**：触屏设备上长按选项，或点击选项旁的 ⓘ 按钮，从底部弹出完整详情；鼠标悬停与键盘聚焦行为保持不变。
- **无障碍**：选项与详情通过 `aria-describedby` 关联；尊重 `prefers-reduced-motion`；补齐键盘操作与可见焦点样式。
- **多题导航浮层**：题目较多时显示导航浮层，可快速跳转，各题已选草稿不丢失。
- **更多语言前缀**：自定义答案行新增日语、韩语、繁体中文前缀；未识别的界面语言继续回退到英文。
- **诊断日志**：`window.__DSH_QUESTION_DIAG__` 提供运行状态与最近事件；同等信息写入 `localStorage` 的 `dsh-question:diag`，便于反馈问题时附上。

### Changed 变更

- 更新 README：补充配置项、触屏详情、无障碍、多题导航与诊断日志说明。

### Fixed 修复

- **兼容性回退**：在不支持新特性的旧版 DSH / 浏览器环境中自动回退到原有交互路径，避免增强脚本整体失效。

## [0.1.3] - 2026-11-08

### Changed 变更

- 仅文档更新：默认 README 改为中文，并补充 npm 版本、许可证与 CI 徽章；无代码改动。

## [0.1.2] - 2026-11-08

### Added 新增

- 多题之间可用 `←` / `→` 切换，已选草稿不丢失。
- 翻页按钮样式，与卡片整体视觉统一。

## [0.1.1] - 2026-11-08

### Added 新增

- 按 DSH 界面语言自动切换中英文文案，无需手动配置。

## [0.1.0] - 2026-11-08

### Added 新增

- 首个版本：选项只显示重点、悬停查看详情、自定义「其他」答案、键盘快捷键、单选圆钮与多选方框。

[Unreleased]: https://github.com/1234ab484/dsh-question/compare/v0.3.2...HEAD
[0.3.2]: https://github.com/1234ab484/dsh-question/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/1234ab484/dsh-question/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/1234ab484/dsh-question/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/1234ab484/dsh-question/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/1234ab484/dsh-question/compare/v0.1.3...v0.2.0
[0.1.3]: https://github.com/1234ab484/dsh-question/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/1234ab484/dsh-question/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/1234ab484/dsh-question/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/1234ab484/dsh-question/releases/tag/v0.1.0
