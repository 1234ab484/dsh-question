# 更新日志 / Changelog

本文件记录 `dsh-question` 的所有重要变更，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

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

[Unreleased]: https://github.com/1234ab484/dsh-question/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/1234ab484/dsh-question/compare/v0.1.3...v0.2.0
[0.1.3]: https://github.com/1234ab484/dsh-question/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/1234ab484/dsh-question/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/1234ab484/dsh-question/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/1234ab484/dsh-question/releases/tag/v0.1.0
